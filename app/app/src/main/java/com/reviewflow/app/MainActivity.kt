package com.reviewflow.app

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Make status bar icons dark on light background
        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
        window.statusBarColor = android.graphics.Color.parseColor("#F7F9FB")

        webView = WebView(this).apply {
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                allowFileAccess = true
                allowContentAccess = true
                useWideViewPort = true
                loadWithOverviewMode = true
                cacheMode = WebSettings.LOAD_DEFAULT
                mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            }

            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val url = request?.url?.toString() ?: return false

                    if (url.startsWith("tel:")) {
                        val intent = Intent(Intent.ACTION_DIAL, Uri.parse(url))
                        startActivity(intent)
                        return true
                    }
                    if (url.startsWith("mailto:")) {
                        val intent = Intent(Intent.ACTION_SENDTO, Uri.parse(url))
                        startActivity(intent)
                        return true
                    }
                    if (url.startsWith("whatsapp:") || url.contains("api.whatsapp.com") || url.contains("wa.me")) {
                        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                        startActivity(intent)
                        return true
                    }
                    if (url.startsWith("http://") || url.startsWith("https://")) {
                        if (
                            url.contains("maps.google") ||
                            url.contains("yelp.com") ||
                            url.contains("tripadvisor.com") ||
                            url.contains("instagram.com") ||
                            url.contains("facebook.com") ||
                            url.contains("fb.com")
                        ) {
                            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                            startActivity(intent)
                            return true
                        }
                    }
                    return false
                }
            }

            addJavascriptInterface(WebAppInterface(this@MainActivity), "AndroidBridge")
        }

        setContentView(webView)

        // Handle Back button gracefully
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript("window.handleAndroidBack ? window.handleAndroidBack() : false") { result ->
                    val handled = result == "true"
                    if (!handled) {
                        if (webView.canGoBack()) {
                            webView.goBack()
                        } else {
                            isEnabled = false
                            onBackPressedDispatcher.onBackPressed()
                        }
                    }
                }
            }
        })

        // Load unified ReviewFlow mobile experience
        webView.loadUrl("file:///android_asset/index.html")
    }

    class WebAppInterface(private val context: Context) {

        private val mainHandler = Handler(Looper.getMainLooper())

        @JavascriptInterface
        fun showToast(message: String) {
            mainHandler.post {
                Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun copyToClipboard(label: String, text: String) {
            mainHandler.post {
                val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                val clip = ClipData.newPlainText(label, text)
                clipboard.setPrimaryClip(clip)
                Toast.makeText(context, "$label copied to clipboard!", Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun openWhatsApp(message: String) {
            try {
                val intent = Intent(Intent.ACTION_VIEW).apply {
                    data = Uri.parse("https://api.whatsapp.com/send?text=" + Uri.encode(message))
                }
                context.startActivity(intent)
            } catch (e: Exception) {
                shareText("ReviewFlow WhatsApp Invite", message)
            }
        }

        @JavascriptInterface
        fun openWhatsAppWithPhone(phone: String, message: String) {
            try {
                val cleanPhone = phone.replace(Regex("[^0-9+]"), "")
                val uri = if (cleanPhone.isNotEmpty()) {
                    Uri.parse("https://api.whatsapp.com/send?phone=" + cleanPhone + "&text=" + Uri.encode(message))
                } else {
                    Uri.parse("https://api.whatsapp.com/send?text=" + Uri.encode(message))
                }
                val intent = Intent(Intent.ACTION_VIEW, uri)
                context.startActivity(intent)
            } catch (e: Exception) {
                openWhatsApp(message)
            }
        }

        @JavascriptInterface
        fun dialPhone(phoneNumber: String) {
            try {
                val intent = Intent(Intent.ACTION_DIAL).apply {
                    data = Uri.parse("tel:" + phoneNumber.replace(Regex("[^0-9+]"), ""))
                }
                context.startActivity(intent)
            } catch (e: Exception) {
                showToast("Cannot dial: $phoneNumber")
            }
        }

        @JavascriptInterface
        fun shareText(title: String, text: String) {
            val sendIntent = Intent().apply {
                action = Intent.ACTION_SEND
                putExtra(Intent.EXTRA_TEXT, text)
                putExtra(Intent.EXTRA_TITLE, title)
                type = "text/plain"
            }
            val shareIntent = Intent.createChooser(sendIntent, title)
            context.startActivity(shareIntent)
        }

        @JavascriptInterface
        fun openExternalUrl(url: String) {
            try {
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                    context.startActivity(intent)
                }
            } catch (e: Exception) {
                showToast("Unable to open link")
            }
        }

        @JavascriptInterface
        fun getDeviceInfo(): String {
            return try {
                val pkgInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    context.packageManager.getPackageInfo(
                        context.packageName,
                        PackageManager.PackageInfoFlags.of(0)
                    )
                } else {
                    @Suppress("DEPRECATION")
                    context.packageManager.getPackageInfo(context.packageName, 0)
                }

                val versionCode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    pkgInfo.longVersionCode
                } else {
                    @Suppress("DEPRECATION")
                    pkgInfo.versionCode.toLong()
                }

                val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                val caps = cm?.getNetworkCapabilities(cm.activeNetwork)
                val isOnline = caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true

                JSONObject().apply {
                    put("platform", "android")
                    put("manufacturer", Build.MANUFACTURER ?: "unknown")
                    put("model", Build.MODEL ?: "unknown")
                    put("device", Build.DEVICE ?: "unknown")
                    put("androidVersion", Build.VERSION.RELEASE ?: "unknown")
                    put("sdkInt", Build.VERSION.SDK_INT)
                    put("appVersion", pkgInfo.versionName ?: "1.0.0")
                    put("appVersionCode", versionCode)
                    put("packageName", context.packageName)
                    put("networkOnline", isOnline)
                }.toString()
            } catch (e: Exception) {
                JSONObject().apply {
                    put("platform", "android")
                    put("error", e.message ?: "device_info_unavailable")
                }.toString()
            }
        }
    }
}
