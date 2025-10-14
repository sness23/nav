// File type detection based on extension
const TYPE_MAP = {
    code: [
        'js', 'ts', 'jsx', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'hpp',
        'cs', 'go', 'rs', 'rb', 'php', 'swift', 'kt', 'scala', 'sh',
        'bash', 'zsh', 'fish', 'html', 'css', 'scss', 'sass', 'less',
        'json', 'xml', 'yaml', 'yml', 'toml', 'sql', 'r', 'lua', 'vim'
    ],
    docs: [
        'md', 'txt', 'pdf', 'doc', 'docx', 'odt', 'rtf', 'tex',
        'pages', 'epub', 'mobi', 'adoc', 'rst', 'org'
    ],
    archive: [
        'zip', 'tar', 'gz', 'bz2', 'xz', 'rar', '7z', 'tgz', 'tbz2',
        'dmg', 'iso', 'img'
    ],
    media: [
        'jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'ico',
        'mp4', 'mov', 'avi', 'mkv', 'flv', 'wmv', 'webm', 'm4v',
        'mp3', 'wav', 'flac', 'ogg', 'aac', 'm4a', 'wma', 'opus',
        'psd', 'ai', 'sketch', 'fig', 'xd', 'blend', 'obj', 'fbx',
        'glb', 'gltf', 'dae', 'stl', '3ds', 'max'
    ],
    binary: [
        'exe', 'dll', 'so', 'dylib', 'app', 'bin', 'dat', 'db',
        'sqlite', 'sqlite3', 'class', 'jar', 'war', 'ear', 'deb',
        'rpm', 'apk', 'ipa', 'msi', 'pkg', 'o', 'a', 'lib', 'wasm'
    ]
};

// Build reverse map for fast lookup
const EXT_TO_TYPE = {};
for (const [type, exts] of Object.entries(TYPE_MAP)) {
    for (const ext of exts) {
        EXT_TO_TYPE[ext] = type;
    }
}

// Get file type from extension
export function getFileType(filename) {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (!ext) return 'system';

    // Check for hidden/system files
    if (filename.startsWith('.')) return 'system';

    return EXT_TO_TYPE[ext] || 'binary';
}

// Check if file is image
export function isImage(filename) {
    const ext = filename.split('.').pop()?.toLowerCase();
    return ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(ext);
}

// Check if file is video
export function isVideo(filename) {
    const ext = filename.split('.').pop()?.toLowerCase();
    return ['mp4', 'mov', 'avi', 'mkv', 'flv', 'wmv', 'webm', 'm4v'].includes(ext);
}

// Check if file is audio
export function isAudio(filename) {
    const ext = filename.split('.').pop()?.toLowerCase();
    return ['mp3', 'wav', 'flac', 'ogg', 'aac', 'm4a', 'wma', 'opus'].includes(ext);
}
