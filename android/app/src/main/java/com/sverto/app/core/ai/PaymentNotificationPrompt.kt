package com.sverto.app.core.ai

import com.google.mlkit.genai.schema.annotations.Generable
import com.google.mlkit.genai.schema.annotations.Guide
import uniffi.sverto_core.AccountListItem
import uniffi.sverto_core.NotificationCapture
import uniffi.sverto_core.OnDeviceNotificationReading

private val WHITESPACE = Regex("""\s+""")
private val CURRENCY_CODE = Regex("""^[A-Z]{3}$""")
private val UNSIGNED_AMOUNT = Regex("""^\d+(\.\d{1,2})?$""")
private const val MAX_TEXT_CHARS = 500
private const val MAX_NAME_CHARS = 100
private const val FIELDS = 6

@Generable("One notification read as a payment or not")
data class PaymentNotificationAnswer(
    @Guide(
        description = "OUT when money left the account, IN when money came in, NONE when it is not a payment",
        enumValues = ["OUT", "IN", "NONE"],
    )
    val direction: String,
    @Guide(description = "Number of the account the money moved in, or 0 if unclear", minimum = 0.0)
    val account: Int,
    @Guide(
        description =
            "Amount as digits with a dot before the cents and no sign, currency or thousands separators, " +
                "like 1234.50; empty when not a payment",
    )
    val amount: String,
    @Guide(description = "ISO currency code of the amount, like EUR; empty when not a payment")
    val currency: String,
    @Guide(description = "Merchant or person; empty when not a payment")
    val merchant: String,
)

fun buildPaymentNotificationPrompt(
    capture: NotificationCapture,
    accounts: List<AccountListItem>,
    structured: Boolean,
): String =
    buildString {
        appendLine("You read one notification from a banking, card or wallet app and say whether it is a payment.")
        appendLine(
            "A payment is money that has moved. Card payments, wallet taps, online purchases, direct debits, " +
                "cash withdrawals and outgoing transfers (paid, spent, you paid, purchase, withdrawal) are money out (OUT). " +
                "Refunds, cashback, incoming transfers and salary (refund, received) are money in (IN).",
        )
        appendLine(
            "Not payments: holds, pre-authorisations and payments that are pending, authorised or reserved; " +
                "declined or failed payments, requests to confirm a payment, codes, offers, " +
                "balance alerts, bills that are due, payment requests from other people, released holds.",
        )
        appendLine()
        appendLine("The user's accounts (number: name, currency):")
        accounts.forEachIndexed { index, account ->
            appendLine("${index + 1}: ${sanitize(account.name, MAX_NAME_CHARS)}, ${account.suggestedCurrency?.ticker ?: "unknown"}")
        }
        appendLine()
        appendLine("App: ${sanitize(capture.appName, MAX_NAME_CHARS)}")
        appendLine("Title: \"${sanitize(capture.title.orEmpty(), MAX_TEXT_CHARS)}\"")
        appendLine("Text: \"${sanitize(capture.text.orEmpty(), MAX_TEXT_CHARS)}\"")
        if (structured) {
            append("Fill in the answer for this notification.")
            return@buildString
        }
        appendLine()
        appendLine("Reply with exactly one line and nothing else.")
        appendLine(
            "If it is a payment: PAYMENT|account number, or 0 if unclear|OUT or IN|amount as digits with a dot " +
                "before the cents and no sign, currency or thousands separators, like 1234.50|ISO currency code|" +
                "merchant or person",
        )
        append("Otherwise: NONE")
    }

fun parsePaymentNotificationReply(
    raw: String,
    accounts: List<AccountListItem>,
): OnDeviceNotificationReading? {
    val line =
        raw
            .lineSequence()
            .map { it.trim().trim('`', '*') }
            .firstOrNull { it.startsWith("PAYMENT", ignoreCase = true) || it.startsWith("NONE", ignoreCase = true) }
            ?: return null
    if (line.startsWith("NONE", ignoreCase = true)) return OnDeviceNotificationReading.NotAPayment
    val fields = line.split('|').map(String::trim)
    if (fields.size < FIELDS) return null
    return payment(
        account = fields[1].toIntOrNull(),
        direction = fields[2],
        amount = fields[3],
        currency = fields[4],
        merchant = fields.drop(FIELDS - 1).joinToString("|"),
        accounts = accounts,
    )
}

fun readingOf(
    answer: PaymentNotificationAnswer,
    accounts: List<AccountListItem>,
): OnDeviceNotificationReading? =
    if (answer.direction.equals("NONE", ignoreCase = true)) {
        OnDeviceNotificationReading.NotAPayment
    } else {
        payment(answer.account, answer.direction, answer.amount, answer.currency, answer.merchant, accounts)
    }

private fun payment(
    account: Int?,
    direction: String,
    amount: String,
    currency: String,
    merchant: String,
    accounts: List<AccountListItem>,
): OnDeviceNotificationReading? {
    val sign =
        when (direction.trim().uppercase()) {
            "OUT" -> "-"
            "IN" -> ""
            else -> return null
        }
    val digits = amount.trim().takeIf(UNSIGNED_AMOUNT::matches) ?: return null
    val code = currency.trim().uppercase().takeIf(CURRENCY_CODE::matches) ?: return null
    return OnDeviceNotificationReading.Payment(
        accountId = account?.let { accounts.getOrNull(it - 1) }?.id,
        amount = sign + digits,
        currency = code,
        description = merchant.trim(),
        categoryId = null,
    )
}

private fun sanitize(
    text: String,
    maxChars: Int,
): String = text.replace(WHITESPACE, " ").trim().take(maxChars)
