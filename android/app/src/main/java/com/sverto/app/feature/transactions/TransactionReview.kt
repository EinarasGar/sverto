package com.sverto.app.feature.transactions

import uniffi.sverto_core.TransactionListItem
import uniffi.sverto_core.TransactionVisibility

internal val TransactionListItem.reviewIds: List<String>
    get() = if (isGroup) children.map { it.id } else listOf(id)

internal val TransactionListItem.needsReview: Boolean
    get() =
        if (isGroup) {
            children.any { it.visibility == TransactionVisibility.GHOST }
        } else {
            visibility == TransactionVisibility.GHOST
        }

internal fun TransactionListItem.reviewed(ids: Collection<String>): TransactionListItem =
    copy(
        visibility = if (id in ids) TransactionVisibility.DEFAULT else visibility,
        children = children.map { it.reviewed(ids) },
    )
