# otel-nodejs

This simple project demonstrates the correlation between a trace and any logs produced inside the trace spans using OpenTelemetry.

## Setup

Install the Node.js dependencies:

```
npm i
```

## Execution

Be sure to set the `OTEL_EXPORTER_OTLP_ENDPOINT` environment variable to point to your Collector endpoint:

```
OTEL_EXPORTER_OTLP_ENDPOINT="http://<collector address>:4318" node main.js
```

The code is configured to export traces and logs via an OTLP HTTP exporter, as such, the default port is 4318. It can be changed in the code ny commenting in/out the appropriate **OTLPTraceExporter** and **OTLPLogExporter** lines and pointing to the correct port number.
