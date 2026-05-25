using System.Text.Json;
using System.Text.Json.Serialization;
using OoxmlValidatorService;

// Configure stdout/stdin for line-buffered NDJSON.
// stdin  : requests from TypeScript wrapper
// stdout : responses to TypeScript wrapper
// stderr : debug/trace logging (consumed by wrapper's stderr handler)
Console.InputEncoding  = System.Text.Encoding.UTF8;
Console.OutputEncoding = System.Text.Encoding.UTF8;

var stdin  = Console.In;
var stdout = Console.Out;
var stderr = Console.Error;

stderr.WriteLine("[ooxml-msvalidator] started");

string? line;
while ((line = stdin.ReadLine()) is not null)
{
    if (string.IsNullOrWhiteSpace(line))
        continue;

    string id = "unknown";
    try
    {
        using var doc = JsonDocument.Parse(line);
        var root = doc.RootElement;

        id = root.TryGetProperty("id", out var idProp) ? idProp.GetString() ?? "unknown" : "unknown";
        var method = root.TryGetProperty("method", out var methodProp) ? methodProp.GetString() : null;

        if (method != "validate")
        {
            WriteError(stdout, id, "E_UNKNOWN_METHOD", $"Unknown method: {method}");
            continue;
        }

        if (!root.TryGetProperty("params", out var paramsEl))
        {
            WriteError(stdout, id, "E_BAD_REQUEST", "Missing 'params' field");
            continue;
        }

        var packageBytes       = paramsEl.TryGetProperty("packageBytes",       out var pb)  ? pb.GetString()  : null;
        var fileFormatVersion  = paramsEl.TryGetProperty("fileFormatVersion",  out var ffv) ? ffv.GetString() : null;

        if (string.IsNullOrEmpty(packageBytes))
        {
            WriteError(stdout, id, "E_BAD_REQUEST", "Missing or empty 'params.packageBytes'");
            continue;
        }

        stderr.WriteLine($"[ooxml-msvalidator] validating id={id} version={fileFormatVersion}");

        Diagnostic[] diagnostics;
        try
        {
            diagnostics = Validator.Validate(packageBytes, fileFormatVersion);
        }
        catch (FormatException ex)
        {
            WriteError(stdout, id, "E_DECODE", $"Base64 decode failed: {ex.Message}");
            continue;
        }
        catch (InvalidOperationException ex)
        {
            WriteError(stdout, id, "E_LOAD", ex.Message);
            continue;
        }
        catch (Exception ex)
        {
            WriteError(stdout, id, "E_VALIDATE", ex.Message);
            continue;
        }

        var response = new ValidateResponse(id, diagnostics);
        var json = JsonSerializer.Serialize(response, AppJsonContext.Default.ValidateResponse);
        stdout.WriteLine(json);
        stdout.Flush();

        stderr.WriteLine($"[ooxml-msvalidator] done id={id} count={diagnostics.Length}");
    }
    catch (JsonException ex)
    {
        stderr.WriteLine($"[ooxml-msvalidator] JSON parse error: {ex.Message}");
        WriteError(stdout, id, "E_PARSE", $"Invalid JSON: {ex.Message}");
    }
    catch (Exception ex)
    {
        stderr.WriteLine($"[ooxml-msvalidator] unexpected error: {ex}");
        WriteError(stdout, id, "E_INTERNAL", ex.Message);
    }
}

stderr.WriteLine("[ooxml-msvalidator] stdin closed, exiting");

static void WriteError(TextWriter stdout, string id, string code, string message)
{
    var resp = new ErrorResponse(id, new ErrorDetail(code, message));
    var json = JsonSerializer.Serialize(resp, AppJsonContext.Default.ErrorResponse);
    stdout.WriteLine(json);
    stdout.Flush();
}
