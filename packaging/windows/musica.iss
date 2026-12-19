; Inno Setup Script for MUSICA Studio Windows Desktop Installer (.exe)
#define MyAppName "MUSICA Studio"
#define MyAppVersion "3.1.0"
#define MyAppPublisher "MUSICA"
#define MyAppURL "https://github.com/amilawjsr/musica"

[Setup]
AppId={{7B6F4B9A-3A5B-4B48-9B4C-9F3F2A1A8C21}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
DefaultDirName={localappdata}\MUSICA
DefaultGroupName={#MyAppName}
OutputDir=..\..\dist
OutputBaseFilename=MUSICA-v{#MyAppVersion}-Windows-Setup
Compression=lzma2
SolidCompression=yes
PrivilegesRequired=lowest
WizardStyle=modern

[Files]
Source: "..\..\musica_app\*"; DestDir: "{app}\musica_app"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "..\..\pyproject.toml"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\..\Start MUSICA (Windows).bat"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\Start MUSICA (Windows).bat"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\Start MUSICA (Windows).bat"

[Run]
Filename: "{app}\Start MUSICA (Windows).bat"; Description: "Launch {#MyAppName}"; Flags: nowait postinstall skipifsilent shellexec
