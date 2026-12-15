package com.sverto.app.core.ai

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import uniffi.sverto_core.AccountListItem
import uniffi.sverto_core.OnDeviceNotificationReading

private val accounts =
    listOf(
        AccountListItem(
            id = "revolut",
            name = "Revolut",
            accountTypeId = 1,
            liquidityTypeId = 1,
            ownershipShare = 1.0,
            balance = null,
            unrealizedGain = null,
            holdingsCount = null,
            suggestedCurrency = null,
            property = null,
            linkedPropertyId = null,
        ),
    )

class PaymentNotificationReplyTest {
    @Test
    fun directionSetsTheSign() {
        assertEquals(
            OnDeviceNotificationReading.Payment(
                accountId = "revolut",
                amount = "-12.50",
                currency = "EUR",
                description = "Tesco",
                categoryId = null,
            ),
            parsePaymentNotificationReply("PAYMENT|1|OUT|12.50|EUR|Tesco", accounts),
        )
        assertEquals(
            OnDeviceNotificationReading.Payment(
                accountId = null,
                amount = "1234",
                currency = "EUR",
                description = "Refund",
                categoryId = null,
            ),
            parsePaymentNotificationReply("PAYMENT|0|in|1234|eur|Refund", accounts),
        )
    }

    @Test
    fun replyWithoutADirectionOrWithAnAmbiguousAmountIsUnread() {
        listOf(
            "PAYMENT|1|12.50|EUR|Tesco",
            "PAYMENT|1|-12.50|EUR|Tesco|x",
            "PAYMENT|1|OUT|-12.50|EUR|Tesco",
            "PAYMENT|1|OUT|€12.50|EUR|Tesco",
            "PAYMENT|1|OUT|12,50|EUR|Tesco",
            "PAYMENT|1|OUT|1,234.50|EUR|Tesco",
            "PAYMENT|1|OUT|1.234|EUR|Tesco",
        ).forEach { assertNull(it, parsePaymentNotificationReply(it, accounts)) }
    }
}
