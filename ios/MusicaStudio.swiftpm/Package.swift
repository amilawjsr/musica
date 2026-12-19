// swift-tools-version: 5.9
import PackageDescription
import AppleProductTypes

let package = Package(
    name: "MusicaStudio",
    platforms: [
        .iOS("17.0")
    ],
    products: [
        .iOSApplication(
            name: "MUSICA Studio",
            targets: ["MusicaStudio"],
            bundleIdentifier: "com.musica.studio.ios",
            teamIdentifier: "",
            displayVersion: "3.0.0",
            bundleVersion: "1",
            appIcon: .placeholder(icon: .sparkles),
            accentColor: .presetColor(.purple),
            supportedDeviceFamilies: [.phone, .pad],
            supportedInterfaceOrientations: [.portrait, .landscapeLeft, .landscapeRight],
            capabilities: [
                .photoLibraryAdd(purposeString: "Save generated music visualization videos to your Photos library.")
            ]
        )
    ],
    targets: [
        .executableTarget(
            name: "MusicaStudio",
            path: "Sources/MusicaStudio"
        )
    ]
)
