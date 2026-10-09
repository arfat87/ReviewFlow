import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { 
  cleanKeyword, 
  extractKeywordsFromCustomerAnswers, 
  extractKeywordsFromReviewText, 
  generateInstantCustomerReply, 
  generateAutoReplyForReview 
} from '../src/lib/seoKeywords.ts';
import { localStore } from '../src/lib/supabase.ts';
import type { CustomerAnswer, SyncedReview } from '../src/types/index.ts';

describe('SEO Search Keywords & AI Auto-Reply Test Suite', () => {

  describe('Keyword Cleaning & Normalization', () => {
    it('should format raw dish phrases to title-cased clean search keywords', () => {
      assert.equal(cleanKeyword('chicken dum biryani'), 'Chicken Dum Biryani');
      assert.equal(cleanKeyword('  butter chicken  '), 'Butter Chicken');
      assert.equal(cleanKeyword('garlic-naan'), 'Garlic Naan');
    });

    it('should filter out empty strings and generic stopwords', () => {
      assert.equal(cleanKeyword(''), '');
      assert.equal(cleanKeyword('the'), '');
      assert.equal(cleanKeyword('and'), '');
      assert.equal(cleanKeyword('hi'), ''); // too short (< 3 chars)
    });
  });

  describe('Keyword Extraction from Customer Answers', () => {
    it('should extract individual dishes from multiple answers', () => {
      const answers: CustomerAnswer[] = [
        {
          questionId: 'q1',
          questionText: 'What dishes or drinks did you order?',
          answerText: 'Chicken Dum Biryani, Mutton Kebab and Butter Naan',
        },
        {
          questionId: 'q2',
          questionText: 'How was our restaurant ambiance & seating?',
          answerText: 'Great family vibe with clean comfortable seating',
        },
        {
          questionId: 'q3',
          questionText: 'How was the service?',
          answerText: 'Fast and courteous team',
        }
      ];

      const extracted = extractKeywordsFromCustomerAnswers(answers, 'RESTAURANT');

      assert.ok(extracted.includes('Chicken Dum Biryani'));
      assert.ok(extracted.includes('Mutton Kebab'));
      assert.ok(extracted.includes('Butter Naan'));
      assert.ok(extracted.includes('Family Friendly Dining'));
      assert.ok(extracted.includes('Quick Courteous Service'));
    });

    it('should return default fallback if no dishes mentioned', () => {
      const answers: CustomerAnswer[] = [
        {
          questionId: 'q9',
          questionText: 'General comment',
          answerText: 'All good',
        }
      ];

      const extracted = extractKeywordsFromCustomerAnswers(answers, 'RESTAURANT');
      assert.ok(extracted.length > 0);
    });
  });

  describe('Instant Customer Auto-Reply Generation', () => {
    it('should create a warm personalized message referencing customer dishes in English', () => {
      const reply = generateInstantCustomerReply({
        businessName: 'Limra Restaurant',
        itemsMentioned: ['Chicken Dum Biryani', 'Garlic Naan'],
        sentiment: 'positive',
        signature: 'Chef Farhan & Limra Team',
        language: 'en',
      });

      assert.ok(reply.includes('Limra Restaurant'));
      assert.ok(reply.includes('Chicken Dum Biryani and Garlic Naan'));
      assert.ok(reply.includes('Chef Farhan & Limra Team'));
    });

    it('should support Hinglish instant auto-replies', () => {
      const reply = generateInstantCustomerReply({
        businessName: 'Limra Restaurant',
        itemsMentioned: ['Mutton Biryani'],
        sentiment: 'positive',
        signature: 'Kitchen Staff',
        language: 'hinglish',
      });

      assert.ok(reply.includes('Limra Restaurant ki taraf se'));
      assert.ok(reply.includes('Mutton Biryani'));
      assert.ok(reply.includes('Kitchen Staff'));
    });

    it('should handle critical sentiment empathetically', () => {
      const reply = generateInstantCustomerReply({
        businessName: 'Limra Restaurant',
        sentiment: 'critical',
        signature: 'Management',
        language: 'en',
      });

      assert.ok(reply.includes('value your honesty'));
      assert.ok(reply.includes('improve your next experience'));
    });
  });

  describe('AI Auto-Pilot Review Reply with SEO Keywords', () => {
    it('should naturally weave target search keywords into positive 5-star replies', () => {
      const review: SyncedReview = {
        id: 'rev_101',
        businessId: 'biz_01',
        platform: 'GOOGLE',
        externalReviewId: 'g_1',
        reviewerName: 'Rohan Sharma',
        starRating: 5,
        comment: 'Outstanding food and quick service! Definitely coming back.',
        reviewDate: new Date().toISOString(),
        replyStatus: 'PENDING_REPLY',
        sentiment: 'positive',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const result = generateAutoReplyForReview({
        review,
        businessName: 'Limra Restaurant',
        targetKeywords: ['Chicken Dum Biryani', 'Family Friendly Dining'],
        signature: 'Chef & Team',
        includeKeywords: true,
      });

      assert.ok(result.replyText.includes('Rohan'));
      assert.ok(result.replyText.includes('5-star'));
      assert.ok(result.replyText.includes('Limra Restaurant'));
      assert.ok(result.replyText.includes('Chicken Dum Biryani'));
      assert.ok(result.replyText.includes('Chef & Team'));
      assert.ok(result.keywordsUsed.length > 0);
    });

    it('should be empathetic and professional on critical reviews without keyword stuffing', () => {
      const review: SyncedReview = {
        id: 'rev_102',
        businessId: 'biz_01',
        platform: 'GOOGLE',
        externalReviewId: 'g_2',
        reviewerName: 'Pooja Iyer',
        starRating: 2,
        comment: 'Waited 45 minutes for our table and order was mixed up.',
        reviewDate: new Date().toISOString(),
        replyStatus: 'PENDING_REPLY',
        sentiment: 'critical',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const result = generateAutoReplyForReview({
        review,
        businessName: 'Limra Restaurant',
        targetKeywords: ['Chicken Dum Biryani'],
        signature: 'General Manager',
        includeKeywords: true,
      });

      assert.ok(result.replyText.includes('Pooja'));
      assert.ok(result.replyText.includes('apologize'));
      assert.ok(result.replyText.includes('General Manager'));
      // Should NOT include promotional keyword stuffing on complaints
      assert.equal(result.keywordsUsed.length, 0);
    });
  });

  describe('LocalStore Search Keywords Bank Lifecycle', () => {
    const testBizId = `test_biz_${Date.now()}`;
    localStore.saveSearchKeywords(testBizId, []);

    it('should add new search keywords and set as priority target', () => {
      const created = localStore.addSearchKeyword(testBizId, 'Butter Chicken Masala', 'MANUAL', true);
      assert.equal(created.keyword, 'Butter Chicken Masala');
      assert.equal(created.occurrences, 1);
      assert.equal(created.isTargetRanking, true);

      const list = localStore.getSearchKeywords(testBizId);
      assert.equal(list.length, 1);
    });

    it('should increment occurrences when same keyword is added again', () => {
      const updated = localStore.addSearchKeyword(testBizId, 'Butter Chicken Masala', 'AUTO_EXTRACTED', true);
      assert.equal(updated.occurrences, 2);

      const list = localStore.getSearchKeywords(testBizId);
      assert.equal(list.length, 1);
      assert.equal(list[0].occurrences, 2);
    });

    it('should toggle priority target flag', () => {
      const list = localStore.getSearchKeywords(testBizId);
      const kwId = list[0].id;

      localStore.toggleKeywordTarget(testBizId, kwId);
      const afterToggle = localStore.getSearchKeywords(testBizId);
      assert.equal(afterToggle[0].isTargetRanking, false);

      localStore.toggleKeywordTarget(testBizId, kwId);
      const reToggle = localStore.getSearchKeywords(testBizId);
      assert.equal(reToggle[0].isTargetRanking, true);
    });

    it('should auto-extract and bulk save keywords', () => {
      const extractedList = ['Crispy Naan', 'Paneer Tikka', 'Mango Lassi'];
      const added = localStore.autoExtractAndSaveKeywords(testBizId, extractedList);

      assert.equal(added.length, 3);
      const list = localStore.getSearchKeywords(testBizId);
      assert.equal(list.length, 4); // 1 previous + 3 new
    });

    it('should delete a keyword from the bank', () => {
      const list = localStore.getSearchKeywords(testBizId);
      const toDelete = list[0].id;

      localStore.deleteSearchKeyword(testBizId, toDelete);
      const afterDelete = localStore.getSearchKeywords(testBizId);
      assert.equal(afterDelete.length, list.length - 1);
    });
  });
});
