using DocumentFormat.OpenXml.Validation;

namespace OoxmlValidatorService;

/// <summary>
/// Converts ValidationErrorInfo instances from the OpenXml SDK into
/// the JSON-serializable Diagnostic records used in the NDJSON protocol.
/// </summary>
internal static class ErrorMapper
{
    public static Diagnostic FromValidationError(ValidationErrorInfo err) =>
        new Diagnostic(
            Severity: MapSeverity(err.ErrorType),
            Code: err.Id ?? "Unknown",
            Message: err.Description ?? string.Empty,
            PartUri: err.Part?.Uri?.OriginalString,
            Xpath: err.Path?.XPath,
            // ValidationErrorInfo.Path does not expose line/column numbers directly.
            // Use 1 as the sentinel value so the TypeScript wrapper converts it to
            // 0-based by subtracting 1 (unknown → 0). When actual position data is
            // available it will already be 1-based from the SDK.
            Line: 1,
            Column: 1
        );

    private static string MapSeverity(ValidationErrorType errorType) =>
        // All error types map to "error" severity.
        // Known values: Schema, Semantic, Package (SDK 3.x).
        // MarkupCompatibility violations are rarely surfaced; catch-all handles them.
        errorType switch
        {
            ValidationErrorType.Schema   => "error",
            ValidationErrorType.Semantic => "error",
            ValidationErrorType.Package  => "error",
            _                            => "error",
        };
}
