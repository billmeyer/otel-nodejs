'use strict';

// Include OTel Trace Dependencies
const {NodeTracerProvider} = require('@opentelemetry/sdk-trace-node')
const {ConsoleSpanExporter, SimpleSpanProcessor} = require('@opentelemetry/sdk-trace-base');
const {resourceFromAttributes} = require('@opentelemetry/resources');
const {ATTR_SERVICE_NAME} = require('@opentelemetry/semantic-conventions');
const {
    diag,
    trace,
    context,
    DiagConsoleLogger,
    DiagLogLevel,
} = require('@opentelemetry/api');

// Enable one of the following Trace Exporters
const {OTLPTraceExporter} = require('@opentelemetry/exporter-trace-otlp-http');
// const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-grpc');
// const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-proto');

// Include OTel Log Dependencies
const logsAPI = require('@opentelemetry/api-logs');
const {
    LoggerProvider,
    SimpleLogRecordProcessor,
    ConsoleLogRecordExporter,
} = require('@opentelemetry/sdk-logs');

const {OTLPLogExporter} = require('@opentelemetry/exporter-logs-otlp-http');
// const {OTLPLogExporter} = require('@opentelemetry/exporter-logs-otlp-grpc');
// const {OTLPLogExporter} = require('@opentelemetry/exporter-logs-otlp-proto');

// Create a resource to specify the SERVICE_NAME we want to use.
// We'll use the same resource for both the Log and Trace Providers.
const resource = resourceFromAttributes({
    [ATTR_SERVICE_NAME]: 'basic-service',
})

// Create the log exporter used to send logs to the Collector.
// For this to work, the `OTEL_EXPORTER_OTLP_ENDPOINT` environment variable
// must be set to the Collector endpoint.
const logExporter = new OTLPLogExporter({
    // headers: {
    //   foo: 'bar'
    // },
});

// To start a logger, you first need to initialize the Logger provider.
// In this example, we send logs to both our LogExporter (ie., the Collector) and the Console
const loggerProvider = new LoggerProvider({
    resource: resource,
    processors: [
        new SimpleLogRecordProcessor(logExporter),
        new SimpleLogRecordProcessor(new ConsoleLogRecordExporter())]
});

//  To create a log record, you first need to get a Logger instance
// const logger = loggerProvider.getLogger('default');

// You can also use global singleton
logsAPI.logs.setGlobalLoggerProvider(loggerProvider);
const logger = logsAPI.logs.getLogger('default');

diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);

// Create the trace exporter used to send traces to the Collector.
// For this to work, the `OTEL_EXPORTER_OTLP_ENDPOINT` environment variable
// must be set to the Collector endpoint.
const traceExporter = new OTLPTraceExporter({
    // headers: {
    //   foo: 'bar'
    // },
});

// To start a tracer, you first need to initialize the Tracer provider.
// In this example, we send traces to both our TraceExporter (ie., the Collector) and the Console
const nodeTracerProvider = new NodeTracerProvider({
    resource: resource,
    spanProcessors: [
        new SimpleSpanProcessor(traceExporter),
        new SimpleSpanProcessor(new ConsoleSpanExporter()),
    ]
});
nodeTracerProvider.register();

const tracer = trace.getTracer('example-otlp-trace-node');

// Create a span. A span must be closed.
const parentSpan = tracer.startSpan('main');
for (let i = 0; i < 3; i += 1) {
    doWork(parentSpan);
}
// Be sure to end the span.
parentSpan.end();

// give some time before it is closed
setTimeout(() => {
    // flush and close the connection.
    traceExporter.shutdown();
}, 2000);

function doWork(parent) {
    // Start another span. In this example, the main method already started a
    // span, so that'll be the parent span, and this will be a child span.
    const ctx = trace.setSpan(context.active(), parent);
    const span = tracer.startSpan('doWork', undefined, ctx);

    logger.emit({
        context: ctx, // Include the context to pass the trace_id and span_id to the log emitter
        severityNumber: logsAPI.SeverityNumber.INFO,
        severityText: 'INFO',
        body: 'doWork() called',
        attributes: {'log.type': 'LogRecord'},
    })

    // simulate some random work.
    for (let i = 0; i <= Math.floor(Math.random() * 40000000); i += 1) {
        // empty
    }
    // Set attributes to the span.
    span.setAttribute('key', 'value');

    span.setAttribute('mapAndArrayValue', [
        0, 1, 2.25, 'otel', {
            foo: 'bar',
            baz: 'json',
            array: [1, 2, 'boom'],
        },
    ]);

    // Annotate our span to capture metadata about our operation
    span.addEvent('invoking doWork');

    // end span
    span.end();
}
