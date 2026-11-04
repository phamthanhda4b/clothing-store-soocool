$files = Get-ChildItem -Path "e:\Nhóm 23_VintFashion\clothing-store\src\main\resources\META-INF\resources" -Recurse -Include *.css,*.html,*.js | Where-Object { !($_.PSIsContainer) }

foreach ($file in $files) {
    $content = Get-Content -Path $file.FullName -Raw -Encoding UTF8
    $original = $content

    $content = $content.Replace("'DM Sans', sans-serif", "'Montserrat', sans-serif")
    $content = $content.Replace("'Playfair Display', serif", "'Montserrat', sans-serif")
    $content = $content.Replace("'Outfit', sans-serif", "'Montserrat', sans-serif")
    $content = $content.Replace("Playfair Display", "Montserrat")
    $content = $content.Replace("family=Playfair+Display:wght@400;700&family=DM+Sans:wght@300;400;500;600&family=Outfit:wght@600;700", "family=Montserrat:wght@300;400;500;600;700")

    if ($content -cne $original) {
        Set-Content -Path $file.FullName -Value $content -Encoding UTF8
        Write-Host "Updated $($file.FullName)"
    }
}
