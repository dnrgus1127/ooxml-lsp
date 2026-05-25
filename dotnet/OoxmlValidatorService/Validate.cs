using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Validation;
using System.IO.Compression;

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
            var content = reader.ReadToEnd();

            // Check for well-known content-type fragments (both main document and
            // template variants are covered by partial string matching).
            if (content.Contains("wordprocessingml", StringComparison.OrdinalIgnoreCase))
                return PackageType.Word;
            if (content.Contains("spreadsheetml", StringComparison.OrdinalIgnoreCase))
                return PackageType.Spreadsheet;
            if (content.Contains("presentationml", StringComparison.OrdinalIgnoreCase))
                return PackageType.Presentation;

            return PackageType.Unknown;
        }
        catch
        {
            return PackageType.Unknown;
        }
    }
}
