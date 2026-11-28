package com.shabab239.telegramstorage

import android.app.Application
import androidx.annotation.Keep
import androidx.work.Configuration

/** Keeps WorkManager's JobScheduler IDs away from Telegram Storage's UIDT job ID (2028). */
@Keep
class TelegramStorageApplication : Application(), Configuration.Provider {
  override val workManagerConfiguration: Configuration
    get() = Configuration.Builder()
      .setJobSchedulerJobIdRange(10_000, 10_999)
      .build()
}
