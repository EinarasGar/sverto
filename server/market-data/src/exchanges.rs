pub fn exchange_label(exchange_code: &str) -> &str {
    match exchange_code {
        "NMS" | "NGM" | "NCM" | "NAS" => "NASDAQ",
        "NYQ" => "NYSE",
        "PCX" => "NYSEARCA",
        "ASE" => "NYSEAMERICAN",
        "BTS" => "CBOE",
        "PNK" | "OQX" | "OQB" | "OEM" | "OGM" => "OTC",
        "GER" => "XETRA",
        "MCE" => "BME",
        "EBS" => "SIX",
        "TOR" => "TSX",
        "VAN" => "TSXV",
        "HKG" => "HKEX",
        "JPX" => "TSE",
        "KSC" => "KRX",
        "TAI" => "TWSE",
        "NSI" => "NSE",
        "SAO" => "B3",
        "MEX" => "BMV",
        "SES" => "SGX",
        other => other,
    }
}
