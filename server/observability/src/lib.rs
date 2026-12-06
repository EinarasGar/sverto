use opentelemetry::propagation::Extractor;
use opentelemetry::trace::TracerProvider;
use opentelemetry::KeyValue;
use opentelemetry_appender_tracing::layer::OpenTelemetryTracingBridge;
use opentelemetry_sdk::logs::{SdkLogger, SdkLoggerProvider};
use opentelemetry_sdk::trace::SdkTracerProvider;
use opentelemetry_sdk::Resource;
use std::sync::OnceLock;
use tracing::Subscriber;
use tracing_opentelemetry::{OpenTelemetryLayer, OpenTelemetrySpanExt};
use tracing_subscriber::layer::SubscriberExt;
use tracing_subscriber::registry::LookupSpan;
use tracing_subscriber::Layer;
use tracing_subscriber::Registry;
use tracing_subscriber::{prelude::*, EnvFilter};

static TRACER_PROVIDER: OnceLock<SdkTracerProvider> = OnceLock::new();
static LOGGER_PROVIDER: OnceLock<SdkLoggerProvider> = OnceLock::new();

pub fn initialize_tracing_subscriber(service_name: &'static str) {
    opentelemetry::global::set_text_map_propagator(
        opentelemetry_sdk::propagation::TraceContextPropagator::new(),
    );

    Registry::default()
        .with(create_print_layer())
        .with(create_env_filter_layer())
        .with(create_opentelemetry_layer(service_name))
        .with(create_opentelemetry_log_layer(service_name))
        .init();
}

pub use reqwest_middleware::ClientWithMiddleware as TracedHttpClient;
pub use reqwest_middleware::RequestBuilder as TracedRequestBuilder;

pub fn create_http_client() -> TracedHttpClient {
    reqwest_middleware::ClientBuilder::new(reqwest::Client::new())
        .with(reqwest_tracing::TracingMiddleware::default())
        .build()
}

pub fn continue_remote_trace(span: &tracing::Span, headers: &http::HeaderMap) {
    let parent = opentelemetry::global::get_text_map_propagator(|propagator| {
        propagator.extract(&HeaderExtractor(headers))
    });
    let _ = span.set_parent(parent);
}

struct HeaderExtractor<'a>(&'a http::HeaderMap);

impl Extractor for HeaderExtractor<'_> {
    fn get(&self, key: &str) -> Option<&str> {
        self.0.get(key).and_then(|value| value.to_str().ok())
    }

    fn keys(&self) -> Vec<&str> {
        self.0.keys().map(http::HeaderName::as_str).collect()
    }
}

pub fn shutdown_tracing() {
    if let Some(provider) = TRACER_PROVIDER.get() {
        let _ = provider.shutdown();
    }
    if let Some(provider) = LOGGER_PROVIDER.get() {
        let _ = provider.shutdown();
    }
}

fn resource(service_name: &'static str) -> Resource {
    let mut builder = Resource::builder();
    if std::env::var_os("OTEL_SERVICE_NAME").is_none() {
        builder = builder.with_service_name(service_name);
    }
    if let Ok(version) = std::env::var("OTEL_SERVICE_VERSION") {
        builder = builder.with_attribute(KeyValue::new("service.version", version));
    }
    builder.build()
}

#[allow(clippy::type_complexity)]
fn create_opentelemetry_layer<S>(
    service_name: &'static str,
) -> Option<Box<dyn Layer<S> + Send + Sync + 'static>>
where
    S: Subscriber + for<'span> LookupSpan<'span> + Send + Sync + 'static,
{
    let configured = [
        "OTEL_EXPORTER_OTLP_TRACES_ENDPOINT",
        "OTEL_EXPORTER_OTLP_ENDPOINT",
    ]
    .iter()
    .any(|name| std::env::var_os(name).is_some());
    if !configured {
        println!("No OTLP endpoint set. OpenTelemetry tracing will not be enabled.");
        return None;
    }

    match opentelemetry_otlp::SpanExporter::builder()
        .with_http()
        .build()
    {
        Ok(exporter) => {
            println!("OTLP/HTTP trace export enabled");
            let tracer_provider = SdkTracerProvider::builder()
                .with_batch_exporter(exporter)
                .with_resource(resource(service_name))
                .build();

            opentelemetry::global::set_tracer_provider(tracer_provider.clone());
            let telemetry = OpenTelemetryLayer::new(tracer_provider.tracer(service_name)).boxed();
            let _ = TRACER_PROVIDER.set(tracer_provider);
            Some(telemetry)
        }
        Err(err) => {
            println!(
                "Error setting up OpenTelemetry tracing. OpenTelemetry will not be enabled. {}",
                err
            );
            None
        }
    }
}

// Only a logs-specific endpoint turns log export on: the general OTLP endpoint can be a
// traces-only receiver.
fn create_opentelemetry_log_layer(
    service_name: &'static str,
) -> Option<OpenTelemetryTracingBridge<SdkLoggerProvider, SdkLogger>> {
    std::env::var_os("OTEL_EXPORTER_OTLP_LOGS_ENDPOINT")?;

    match opentelemetry_otlp::LogExporter::builder()
        .with_http()
        .build()
    {
        Ok(exporter) => {
            println!("OTLP/HTTP log export enabled");
            let logger_provider = SdkLoggerProvider::builder()
                .with_resource(resource(service_name))
                .with_batch_exporter(exporter)
                .build();
            let layer = OpenTelemetryTracingBridge::new(&logger_provider);
            let _ = LOGGER_PROVIDER.set(logger_provider);
            Some(layer)
        }
        Err(err) => {
            println!(
                "Error setting up OpenTelemetry logs. OpenTelemetry logs will not be enabled. {}",
                err
            );
            None
        }
    }
}

fn create_print_layer() -> Box<dyn Layer<Registry> + Send + Sync> {
    let format = std::env::var("LOG_FORMAT").expect("LOG_FORMAT must be set to pretty or json");
    match format.as_str() {
        "pretty" => tracing_subscriber::fmt::layer().pretty().boxed(),
        "json" => tracing_subscriber::fmt::layer()
            .json()
            .flatten_event(true)
            .with_span_list(false)
            .boxed(),
        other => panic!("LOG_FORMAT must be pretty or json, got {other}"),
    }
}

/// Creates an env filter from `RUST_LOG`. If invalid, panics. If empty or unset,
/// falls back to the default (errors only).
fn create_env_filter_layer() -> Option<EnvFilter> {
    let rust_log = std::env::var("RUST_LOG").unwrap_or_else(|_| {
        println!("RUST_LOG not set. Error environment filter will be used.");
        "".into()
    });
    match tracing_subscriber::EnvFilter::try_new(rust_log) {
        Ok(filter) => Some(filter),
        Err(err) => {
            println!(
                "Failed to create env filter for tracing. No environment filter will be set. {}",
                err
            );
            None
        }
    }
}
