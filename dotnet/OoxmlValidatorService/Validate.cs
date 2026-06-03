using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Validation;
using System.IO.Compression;
using System.Text.RegularExpressions;

namespace OoxmlValidatorService;

/// <summary>
/// Wraps OpenXmlValidator to validate an in-memory OOXML package.
/// </summary>
internal static class Validator
{
    /// <summary>
    /// Validates the given base64-encoded ZIP bytes using the specified
    /// FileFormatVersions mode.
    /// </summary>
    /// <returns>Array of Diagnostic records ready for JSON serialization.</returns>
    public static Diagnostic[] Validate(string packageBytesBase64, string? fileFormatVersionStr)
    {
        byte[] bytes = Convert.FromBase64String(packageBytesBase64);
        var version = FileFormatVersionMapper.Parse(fileFormatVersionStr);

        using var stream = new MemoryStream(bytes, writable: false);
        var packageType = DetectPackageType(bytes);

        using OpenXmlPackage pkg = packageType switch
        {
            PackageType.Word         => WordprocessingDocument.Open(stream, isEditable: false),
            PackageType.Spreadsheet  => SpreadsheetDocument.Open(stream, isEditable: false),
            PackageType.Presentation => PresentationDocument.Open(stream, isEditable: false),
            _                        => throw new InvalidOperationException(
                                            "Could not determine OOXML package type from [Content_Types].xml"),
        };

        var validator = new OpenXmlValidator(version);
        var errors = validator.Validate(pkg);
        return errors.Select(ErrorMapper.FromValidationError).ToArray();
    }

    private enum PackageType { Word, Spreadsheet, Presentation, Unknown }

    /// <summary>
    /// Determines the OOXML package type by inspecting [Content_Types].xml
    /// for well-known content-type strings.
    /// </summary>
    private static PackageType DetectPackageType(byte[] bytes)
    {
        try
        {
            using var zip = new ZipArchive(new MemoryStream(bytes, writable: false), ZipArchiveMode.Read);
            var contentTypesEntry = zip.GetEntry("[Content_Types].xml");
            if (contentTypesEntry is null)
                return PackageType.Unknown;

            using var reader = new StreamReader(contentTypesEntry.Open());
            var content = reader.ReadToEnd().ToLowerInvariant();

            // First pass: the package's *main* part decides the document type.
            // Only the host's main part carries a ".main+xml" content type;
            // embedded sub-packages (e.g. a PPTX chart's backing xlsx, or a
            // DOCX embedding a PPTX) advertise their own *ml content types
            // without ".main+xml" and would otherwise win on a naive substring
            // match. The family token must sit inside the same content-type
            // string as "main+xml" (no quote/angle/space allowed between them).
            if (Regex.IsMatch(content, @"presentationml\.[a-z.+]*main\+xml"))
                return PackageType.Presentation;
            if (Regex.IsMatch(content, @"wordprocessingml\.[a-z.+]*main\+xml"))
                return PackageType.Word;
            if (Regex.IsMatch(content, @"spreadsheetml\.[a-z.+]*main\+xml"))
                return PackageType.Spreadsheet;

            // Fallback for malformed packages with no ".main+xml" content type.
            // Spreadsheet is checked last so an embedded xlsx cannot shadow the
            // host presentation/document type.
            if (content.Contains("presentationml"))
                return PackageType.Presentation;
            if (content.Contains("wordprocessingml"))
                return PackageType.Word;
            if (content.Contains("spreadsheetml"))
                return PackageType.Spreadsheet;

            return PackageType.Unknown;
        }
        catch
        {
            return PackageType.Unknown;
        }
    }
}
