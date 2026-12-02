use serde::{Deserialize, Deserializer, Serialize, Serializer};

validated_string_type!(
    Counterparty,
    max_len = 500,
    description = "Who sent or received a transfer"
);
