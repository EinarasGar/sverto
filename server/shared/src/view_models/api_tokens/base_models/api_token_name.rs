use serde::{Deserialize, Deserializer, Serialize, Serializer};

validated_string_type!(ApiTokenName, max_len = 100, description = "API token name");
