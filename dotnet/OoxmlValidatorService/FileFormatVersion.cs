using DocumentFormat.OpenXml;

namespace OoxmlValidatorService;

/// <summary>
/// Maps the string fileFormatVersion from the NDJSON protocol to
/// DocumentFormat.OpenXml.FileFormatVersions enum values.
/// </summary>
internal static class FileFormatVersionMapper
{
    public static FileFormatVersions Parse(string? version) =>
        version switch
        {
            "Office2007"    => FileFormatVersions.Office2007,
            "Office2010"    => FileFormatVersions.Office2010,
            "Office2013"    => FileFormatVersions.Office2013,
            "Office2016"    => FileFormatVersions.Office2016,
            "Office2019"    => FileFormatVersions.Office2019,
            "Microsoft365"  => FileFormatVersions.Microsoft365,
            _               => FileFormatVersions.Microsoft365,  // default
        };
}
