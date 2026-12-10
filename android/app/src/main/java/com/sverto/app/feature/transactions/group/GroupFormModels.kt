package com.sverto.app.feature.transactions.group

import com.sverto.app.core.Money
import uniffi.sverto_core.CreateTransactionInput
import java.math.BigDecimal

data class GroupFormState(
    val date: Long? = null,
    val description: String = "",
    val categoryId: Int? = null,
    val categoryName: String = "",
    val categoryFromAi: Boolean = false,
    val transactions: List<GroupTransactionItem> = emptyList(),
)

data class GroupTransactionItem(
    val input: CreateTransactionInput,
    val descriptionDisplay: String,
    val typeLabel: String,
    val accountName: String,
    val assetDisplay: String,
    val categoryName: String = "",
    val secondaryAccountName: String = "",
    val secondaryAssetDisplay: String = "",
    val originAssetDisplay: String = "",
) {
    val amountWithUnit: String
        get() {
            val unit = assetDisplay.substringBefore(" — ")
            val exact = BigDecimal.valueOf(input.primaryAmount).stripTrailingZeros().toPlainString()
            if (exact.substringAfter('.', "").length <= 2) return Money.format(input.primaryAmount, unit)
            return if (unit.isEmpty()) exact else "$exact $unit"
        }
}

enum class GroupSubmitState {
    IDLE,
    SUBMITTING,
    SUCCESS,
}
