-keepattributes *Annotation*

# Rust resolves these classes and their static Kotlin bridges by literal JNI names.
# Keep the complete boundary so release minification cannot remove a newly added
# JNI entry point that has no Java/Kotlin caller.
-keep class com.shabab239.telegramstorage.MainActivity { *; }
-keep class com.shabab239.telegramstorage.UploadForegroundService { *; }
-keep class com.shabab239.telegramstorage.MediaPlayerActivity { *; }
-keep class com.shabab239.telegramstorage.PlaybackService { *; }
-keep class com.shabab239.telegramstorage.TransferJobService { *; }
-keep class com.shabab239.telegramstorage.TransferRecoveryWorker { *; }
-keep class com.shabab239.telegramstorage.TelegramStorageApplication { *; }
