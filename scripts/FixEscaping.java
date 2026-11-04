import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.stream.Stream;

public class FixEscaping {
    public static void main(String[] args) throws Exception {
        String dir = "e:\\Nhóm 23_VintFashion\\clothing-store\\src\\main\\resources\\META-INF\\resources\\js";

        try (Stream<Path> paths = Files.walk(Paths.get(dir))) {
            paths.filter(Files::isRegularFile).filter(p -> p.toString().endsWith(".js")).forEach(path -> {
                try {
                    String content = Files.readString(path);
                    if (content.contains("\\${")) {
                        content = content.replace("\\${", "${");
                        Files.writeString(path, content);
                        System.out.println("Fixed: " + path.getFileName());
                    }
                } catch (Exception e) {
                    e.printStackTrace();
                }
            });
        }
    }
}
