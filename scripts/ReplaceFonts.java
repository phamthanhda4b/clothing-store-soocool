import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.stream.Stream;

public class ReplaceFonts {
    public static void main(String[] args) {
        String dirPath = "e:/Nhóm 23_VintFashion/clothing-store/src/main/resources/META-INF/resources";
        try (Stream<Path> paths = Files.walk(Paths.get(dirPath))) {
            paths.filter(Files::isRegularFile)
                 .filter(p -> {
                     String name = p.toString();
                     return name.endsWith(".css") || name.endsWith(".html") || name.endsWith(".js");
                 })
                 .forEach(ReplaceFonts::processFile);
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    private static void processFile(Path path) {
        try {
            String content = new String(Files.readAllBytes(path), StandardCharsets.UTF_8);
            String original = content;

            content = content.replace("'DM Sans', sans-serif", "'Montserrat', sans-serif");
            content = content.replace("'Playfair Display', serif", "'Montserrat', sans-serif");
            content = content.replace("'Outfit', sans-serif", "'Montserrat', sans-serif");
            content = content.replace("Playfair Display", "Montserrat");
            content = content.replace("family=Playfair+Display:wght@400;700&family=DM+Sans:wght@300;400;500;600&family=Outfit:wght@600;700", "family=Montserrat:wght@300;400;500;600;700");

            if (!content.equals(original)) {
                Files.write(path, content.getBytes(StandardCharsets.UTF_8));
                System.out.println("Updated " + path.toString());
            }
        } catch (IOException e) {
            e.printStackTrace();
        }
    }
}
