package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.animation.Crossfade
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import com.example.ui.MainViewModel
import com.example.ui.screens.CustomerReviewScreen
import com.example.ui.screens.MainDashboardScreen
import com.example.ui.theme.MyApplicationTheme

enum class AppViewMode {
    DASHBOARD,
    CUSTOMER_FLOW
}

class MainActivity : ComponentActivity() {

    private val viewModel: MainViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MyApplicationTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    ReviewAssistantApp(viewModel = viewModel)
                }
            }
        }
    }
}

@Composable
fun ReviewAssistantApp(viewModel: MainViewModel) {
    var viewMode by remember { mutableStateOf(AppViewMode.DASHBOARD) }

    Crossfade(targetState = viewMode, label = "AppViewTransition") { mode ->
        when (mode) {
            AppViewMode.DASHBOARD -> {
                MainDashboardScreen(
                    viewModel = viewModel,
                    onLaunchCustomerFlow = { businessId, campaignId ->
                        viewModel.prepareCustomerSession(businessId, campaignId) {
                            viewMode = AppViewMode.CUSTOMER_FLOW
                        }
                    }
                )
            }

            AppViewMode.CUSTOMER_FLOW -> {
                CustomerReviewScreen(
                    viewModel = viewModel,
                    onExit = {
                        viewMode = AppViewMode.DASHBOARD
                    }
                )
            }
        }
    }
}
