package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Analytics
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Dashboard
import androidx.compose.material.icons.filled.HelpOutline
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.QrCode
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.QuestionAnswer
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.RadioButtonUnchecked
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.entity.BusinessEntity
import com.example.ui.AnalyticsDateFilter
import com.example.ui.MainViewModel
import com.example.ui.theme.AmberAccent
import com.example.ui.theme.EmeraldSuccess
import com.example.ui.theme.IndigoPrimary
import com.example.ui.theme.Slate100
import com.example.ui.theme.Slate500
import com.example.ui.theme.Slate700
import com.example.ui.theme.Slate900
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

enum class DashboardNavTab {
    OVERVIEW,
    QR_STUDIO,
    QUESTIONS,
    ANALYTICS,
    SETTINGS
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MainDashboardScreen(
    viewModel: MainViewModel,
    onLaunchCustomerFlow: (businessId: String, campaignId: String?) -> Unit
) {
    val businesses by viewModel.businesses.collectAsState()
    val selectedBusiness by viewModel.selectedBusiness.collectAsState()
    val campaigns by viewModel.campaigns.collectAsState()
    val sessions by viewModel.sessions.collectAsState()

    var activeTab by remember { mutableStateOf(DashboardNavTab.OVERVIEW) }
    var showSwitchBusinessDialog by remember { mutableStateOf(false) }
    var showCreateBusinessDialog by remember { mutableStateOf(false) }

    val currentBusiness = selectedBusiness

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .clickable { showSwitchBusinessDialog = true }
                            .padding(vertical = 4.dp)
                    ) {
                        Surface(
                            shape = CircleShape,
                            color = IndigoPrimary.copy(alpha = 0.15f),
                            modifier = Modifier.size(36.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = Icons.Default.Storefront,
                                    contentDescription = null,
                                    tint = IndigoPrimary,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }

                        Spacer(modifier = Modifier.width(10.dp))

                        Column {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    text = currentBusiness?.name ?: "Review Assistant",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Icon(
                                    imageVector = Icons.Default.KeyboardArrowDown,
                                    contentDescription = "Switch Business",
                                    tint = Slate500,
                                    modifier = Modifier.size(20.dp)
                                )
                            }
                            Text(
                                text = "${currentBusiness?.category ?: "Restaurant"} • /r/${currentBusiness?.slug ?: ""}",
                                style = MaterialTheme.typography.bodySmall,
                                color = Slate500
                            )
                        }
                    }
                },
                actions = {
                    IconButton(onClick = { showCreateBusinessDialog = true }) {
                        Icon(Icons.Default.Add, contentDescription = "Add Business", tint = IndigoPrimary)
                    }

                    if (currentBusiness != null) {
                        Button(
                            onClick = {
                                onLaunchCustomerFlow(currentBusiness.id, campaigns.firstOrNull()?.id)
                            },
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary),
                            modifier = Modifier
                                .padding(end = 12.dp)
                                .testTag("top_test_flow_button")
                        ) {
                            Icon(Icons.Default.QrCodeScanner, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Test Flow", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.surface
                )
            )
        },
        bottomBar = {
            NavigationBar(
                containerColor = MaterialTheme.colorScheme.surface,
                tonalElevation = 8.dp
            ) {
                NavigationBarItem(
                    selected = activeTab == DashboardNavTab.OVERVIEW,
                    onClick = { activeTab = DashboardNavTab.OVERVIEW },
                    icon = { Icon(Icons.Default.Dashboard, contentDescription = "Dashboard") },
                    label = { Text("Overview") },
                    colors = NavigationBarItemDefaults.colors(selectedIconColor = IndigoPrimary)
                )
                NavigationBarItem(
                    selected = activeTab == DashboardNavTab.QR_STUDIO,
                    onClick = { activeTab = DashboardNavTab.QR_STUDIO },
                    icon = { Icon(Icons.Default.QrCode, contentDescription = "QR Studio") },
                    label = { Text("QR Studio") },
                    colors = NavigationBarItemDefaults.colors(selectedIconColor = IndigoPrimary)
                )
                NavigationBarItem(
                    selected = activeTab == DashboardNavTab.QUESTIONS,
                    onClick = { activeTab = DashboardNavTab.QUESTIONS },
                    icon = { Icon(Icons.Default.QuestionAnswer, contentDescription = "Questions") },
                    label = { Text("Questions") },
                    colors = NavigationBarItemDefaults.colors(selectedIconColor = IndigoPrimary)
                )
                NavigationBarItem(
                    selected = activeTab == DashboardNavTab.ANALYTICS,
                    onClick = { activeTab = DashboardNavTab.ANALYTICS },
                    icon = { Icon(Icons.Default.Analytics, contentDescription = "Analytics") },
                    label = { Text("Analytics") },
                    colors = NavigationBarItemDefaults.colors(selectedIconColor = IndigoPrimary)
                )
                NavigationBarItem(
                    selected = activeTab == DashboardNavTab.SETTINGS,
                    onClick = { activeTab = DashboardNavTab.SETTINGS },
                    icon = { Icon(Icons.Default.Settings, contentDescription = "Settings") },
                    label = { Text("Settings") },
                    colors = NavigationBarItemDefaults.colors(selectedIconColor = IndigoPrimary)
                )
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .background(MaterialTheme.colorScheme.background)
        ) {
            when (activeTab) {
                DashboardNavTab.OVERVIEW -> {
                    DashboardOverviewTab(
                        viewModel = viewModel,
                        business = currentBusiness,
                        onNavigateToTab = { activeTab = it },
                        onLaunchCustomerFlow = onLaunchCustomerFlow
                    )
                }

                DashboardNavTab.QR_STUDIO -> {
                    QrStudioScreen(
                        viewModel = viewModel,
                        onLaunchCustomerFlow = onLaunchCustomerFlow
                    )
                }

                DashboardNavTab.QUESTIONS -> {
                    QuestionBuilderScreen(
                        viewModel = viewModel
                    )
                }

                DashboardNavTab.ANALYTICS -> {
                    AnalyticsScreen(
                        viewModel = viewModel
                    )
                }

                DashboardNavTab.SETTINGS -> {
                    BusinessSettingsScreen(
                        viewModel = viewModel
                    )
                }
            }
        }
    }

    if (showSwitchBusinessDialog) {
        SwitchBusinessDialog(
            businesses = businesses,
            selectedId = currentBusiness?.id,
            onSelect = { viewModel.selectBusiness(it) },
            onAddNew = { showCreateBusinessDialog = true },
            onDismiss = { showSwitchBusinessDialog = false }
        )
    }

    if (showCreateBusinessDialog) {
        CreateBusinessDialog(
            viewModel = viewModel,
            onDismiss = { showCreateBusinessDialog = false }
        )
    }
}

@Composable
private fun DashboardOverviewTab(
    viewModel: MainViewModel,
    business: BusinessEntity?,
    onNavigateToTab: (DashboardNavTab) -> Unit,
    onLaunchCustomerFlow: (businessId: String, campaignId: String?) -> Unit
) {
    val campaigns by viewModel.campaigns.collectAsState()
    val sessions by viewModel.sessions.collectAsState()
    val analytics = remember(sessions, campaigns) {
        viewModel.computeAnalytics(AnalyticsDateFilter.ALL_TIME)
    }

    val currentBusiness = business ?: return

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Hero Card
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            elevation = CardDefaults.cardElevation(defaultElevation = 3.dp)
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = currentBusiness.name,
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            text = currentBusiness.category,
                            style = MaterialTheme.typography.bodySmall,
                            color = Slate500
                        )
                    }

                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = if (currentBusiness.googleReviewUrl.isNotBlank()) EmeraldSuccess.copy(alpha = 0.15f) else AmberAccent.copy(alpha = 0.15f)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(
                                shape = CircleShape,
                                color = if (currentBusiness.googleReviewUrl.isNotBlank()) EmeraldSuccess else AmberAccent,
                                modifier = Modifier.size(8.dp)
                            ) {}
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = if (currentBusiness.googleReviewUrl.isNotBlank()) "Google Active" else "Link Pending",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = if (currentBusiness.googleReviewUrl.isNotBlank()) EmeraldSuccess else Slate900
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                Text(
                    text = "Help customers express their genuine experience in natural words. Never fake or force 5 stars.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Slate700
                )

                Spacer(modifier = Modifier.height(16.dp))

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Button(
                        onClick = {
                            onLaunchCustomerFlow(currentBusiness.id, campaigns.firstOrNull()?.id)
                        },
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary),
                        modifier = Modifier.weight(1f)
                    ) {
                        Icon(Icons.Default.QrCodeScanner, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Test Customer Flow")
                    }

                    OutlinedButton(
                        onClick = { onNavigateToTab(DashboardNavTab.QR_STUDIO) },
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Default.QrCode, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Get QR")
                    }
                }
            }
        }

        // Stats Row
        Text(
            text = "Review Activity",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            SummaryCard(
                title = "QR Scans",
                value = "${analytics.totalScans}",
                modifier = Modifier.weight(1f)
            )
            SummaryCard(
                title = "Sessions",
                value = "${analytics.totalSessions}",
                modifier = Modifier.weight(1f)
            )
            SummaryCard(
                title = "Google Clicks",
                value = "${analytics.googleClicks}",
                modifier = Modifier.weight(1f)
            )
        }

        // Setup Checklist Card (Section 111)
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
        ) {
            Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Launch Checklist",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )

                ChecklistItem(
                    title = "Business profile created",
                    isComplete = true
                )
                ChecklistItem(
                    title = "Google Review link added",
                    isComplete = currentBusiness.googleReviewUrl.isNotBlank(),
                    onClick = { onNavigateToTab(DashboardNavTab.SETTINGS) }
                )
                ChecklistItem(
                    title = "Review questions ready",
                    isComplete = true,
                    onClick = { onNavigateToTab(DashboardNavTab.QUESTIONS) }
                )
                ChecklistItem(
                    title = "QR code campaigns generated",
                    isComplete = campaigns.isNotEmpty(),
                    onClick = { onNavigateToTab(DashboardNavTab.QR_STUDIO) }
                )
                ChecklistItem(
                    title = "Place QR on table, counter, or bill",
                    isComplete = analytics.totalScans > 0,
                    onClick = { onNavigateToTab(DashboardNavTab.QR_STUDIO) }
                )
            }
        }

        // Recent Customer Sessions (Section 27 & 28)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Recent Customer Sessions",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
            IconButton(onClick = { onNavigateToTab(DashboardNavTab.ANALYTICS) }) {
                Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = "View All", tint = IndigoPrimary)
            }
        }

        if (sessions.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "No review activity yet.\nShare your QR code with customers to get started.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = Slate500,
                    textAlign = androidx.compose.ui.text.style.TextAlign.Center
                )
            }
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                val sdf = remember { SimpleDateFormat("MMM dd, HH:mm", Locale.getDefault()) }
                sessions.take(4).forEach { s ->
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(6.dp),
                                    color = when (s.status) {
                                        "google_opened" -> AmberAccent.copy(alpha = 0.2f)
                                        "copied" -> EmeraldSuccess.copy(alpha = 0.15f)
                                        else -> IndigoPrimary.copy(alpha = 0.12f)
                                    }
                                ) {
                                    Text(
                                        text = when (s.status) {
                                            "google_opened" -> "Google Clicked"
                                            "copied" -> "Review Copied"
                                            else -> "Draft Generated"
                                        },
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = when (s.status) {
                                            "google_opened" -> Slate900
                                            "copied" -> EmeraldSuccess
                                            else -> IndigoPrimary
                                        }
                                    )
                                }

                                Text(
                                    text = sdf.format(Date(s.createdAt)),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = Slate500
                                )
                            }

                            if (!s.generatedReview.isNullOrBlank()) {
                                Spacer(modifier = Modifier.height(8.dp))
                                Text(
                                    text = "\"${s.customerEditedReview ?: s.generatedReview}\"",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Slate700,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SummaryCard(
    title: String,
    value: String,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Text(text = title, style = MaterialTheme.typography.labelSmall, color = Slate500)
            Spacer(modifier = Modifier.height(4.dp))
            Text(text = value, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun ChecklistItem(
    title: String,
    isComplete: Boolean,
    onClick: (() -> Unit)? = null
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(enabled = onClick != null) { onClick?.invoke() }
            .padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            imageVector = if (isComplete) Icons.Filled.CheckCircle else Icons.Outlined.RadioButtonUnchecked,
            contentDescription = null,
            tint = if (isComplete) EmeraldSuccess else Slate500,
            modifier = Modifier.size(20.dp)
        )
        Spacer(modifier = Modifier.width(10.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = if (isComplete) FontWeight.Normal else FontWeight.Medium,
            color = if (isComplete) Slate700 else MaterialTheme.colorScheme.onSurface
        )
    }
}
