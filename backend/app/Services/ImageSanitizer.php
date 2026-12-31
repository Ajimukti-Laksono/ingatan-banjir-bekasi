<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageSanitizer
{
    /**
     * Store an uploaded image in public storage with EXIF metadata stripped.
     *
     * @return array{url: string, width: int|null, height: int|null}
     */
    public function storeWithoutExif(UploadedFile $file, string $directory = 'reports'): array
    {
        $raw = file_get_contents($file->getRealPath());
        $imageInfo = @getimagesizefromstring($raw);
        $width = $imageInfo[0] ?? null;
        $height = $imageInfo[1] ?? null;

        if ($raw !== false && function_exists('imagecreatefromstring')) {
            $resource = @imagecreatefromstring($raw);
            if ($resource !== false) {
                ob_start();
                imagejpeg($resource, null, 82);
                $cleanJpeg = ob_get_clean();
                imagedestroy($resource);

                if (is_string($cleanJpeg) && $cleanJpeg !== '') {
                    $path = "{$directory}/" . Str::uuid() . '.jpg';
                    Storage::disk('public')->put($path, $cleanJpeg);

                    return [
                        'url' => asset('storage/' . $path),
                        'width' => $width,
                        'height' => $height,
                    ];
                }
            }
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: 'jpg');
        if ($raw !== false && in_array($extension, ['jpg', 'jpeg'], true)) {
            $raw = $this->stripJpegMetadata($raw);
            $extension = 'jpg';
        }

        $path = "{$directory}/" . Str::uuid() . '.' . $extension;
        Storage::disk('public')->put($path, $raw !== false ? $raw : $file->get());

        return [
            'url' => asset('storage/' . $path),
            'width' => $width,
            'height' => $height,
        ];
    }

    /**
     * Remove APP1..APP15 (EXIF/XMP/IPTC) and COM segments from a JPEG binary.
     */
    private function stripJpegMetadata(string $data): string
    {
        if (strlen($data) < 4 || substr($data, 0, 2) !== "\xFF\xD8") {
            return $data;
        }

        $out = "\xFF\xD8";
        $len = strlen($data);
        $pos = 2;

        while ($pos < $len - 1) {
            if ($data[$pos] !== "\xFF") {
                $out .= substr($data, $pos);
                break;
            }

            $marker = ord($data[$pos + 1]);

            if ($marker === 0xDA) {
                // Start of Scan: copy remaining entropy-coded image data as-is
                $out .= substr($data, $pos);
                break;
            }

            if ($marker === 0xD9) {
                $out .= "\xFF\xD9";
                break;
            }

            if ($marker === 0x00 || ($marker >= 0xD0 && $marker <= 0xD7)) {
                $out .= substr($data, $pos, 2);
                $pos += 2;
                continue;
            }

            if ($pos + 3 >= $len) {
                break;
            }

            $segLen = unpack('n', substr($data, $pos + 2, 2))[1];
            if ($segLen < 2 || $pos + 2 + $segLen > $len) {
                $out .= substr($data, $pos);
                break;
            }

            // Strip APP1..APP15 (0xE1..0xEF, includes EXIF & XMP) and COM (0xFE)
            $isMetadata = ($marker >= 0xE1 && $marker <= 0xEF) || $marker === 0xFE;
            if (!$isMetadata) {
                $out .= substr($data, $pos, 2 + $segLen);
            }

            $pos += 2 + $segLen;
        }

        return $out;
    }
}
