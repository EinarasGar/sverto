use ai::models::toolbox::ToolSpec;

pub struct AiToolDto {
    pub name: String,
    pub description: String,
    pub parameters: serde_json::Value,
    pub read_only: bool,
}

impl From<ToolSpec> for AiToolDto {
    fn from(spec: ToolSpec) -> Self {
        Self {
            name: spec.name,
            description: spec.description,
            parameters: spec.parameters,
            read_only: spec.read_only,
        }
    }
}

pub struct AiToolResultDto {
    pub text: String,
    pub is_error: bool,
}
