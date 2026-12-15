package com.sverto.app.core.ai

sealed interface StructuredReply<out T> {
    data class Answer<T>(
        val value: T,
    ) : StructuredReply<T>

    data object Unreadable : StructuredReply<Nothing>
}
