using System.Text.Json.Serialization;

namespace OoxmlValidatorService;

// ---------------------------------------------------------------------------
// Protocol models — kept in a single file to make the source-generator
// [JsonSerializable] attributes easy to maintain alongside the types.
// ---------------------------------------------------------------------------

internal record Diagnostic(
    [property: JsonPropertyName("severity")] string Severity,
    [property: JsonPropertyName("code")]     string Code,
    [property: JsonPropertyName("message")]  string Message,
    [property: JsonPropertyName("partUri")]  string? PartUri,
    [property: JsonPropertyName("xpath")]    string? Xpath,
    [property: JsonPropertyName("line")]     int Line,
    [property: JsonPropertyName("column")]   int Column
);

internal record ErrorDetail(
    [property: JsonPropertyName("code")]    string Code,
    [property: JsonPropertyName("message")] string Message
);

internal record ValidateResponse(
    [property: JsonPropertyName("id")]          string Id,
    [property: JsonPropertyName("diagnostics")] Diagnostic[] Diagnostics
)
{
    [JsonPropertyName("ok")]
    public bool Ok => true;
}

internal record ErrorResponse(
    [property: JsonPropertyName("id")]    string Id,
    [property: JsonPropertyName("error")] ErrorDetail Error
)
{
    [JsonPropertyName("ok")]
    public bool Ok => false;
}

// ---------------------------------------------------------------------------
// AOT-safe JSON source generator context
// ---------------------------------------------------------------------------

[JsonSerializable(typeof(ValidateResponse))]
[JsonSerializable(typeof(ErrorResponse))]
[JsonSerializable(typeof(Diagnostic))]
[JsonSerializable(typeof(Diagnostic[]))]
[JsonSerializable(typeof(ErrorDetail))]
[JsonSourceGenerationOptions(
    PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull)]
internal partial class AppJsonContext : JsonSerializerContext { }
