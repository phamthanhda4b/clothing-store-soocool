import java.io.*;
import java.nio.file.*;

public class SplitterIndex2 {
    public static void main(String[] args) throws Exception {
        String base = "e:/Nhóm 23_VintFashion/clothing-store/src/main/resources/META-INF/resources";
        Path indexPath = Paths.get(base, "Index.html");
        String content = new String(Files.readAllBytes(indexPath), "UTF-8");

        // 1. Extract first <style> block
        int styleStart1 = content.indexOf("<style>");
        int styleEnd1 = content.indexOf("</style>", styleStart1);
        if (styleStart1 != -1 && styleEnd1 != -1) {
            String cssContent = content.substring(styleStart1 + 7, styleEnd1).trim();
            Path cssDir = Paths.get(base, "css");
            Files.createDirectories(cssDir);
            Files.write(Paths.get(cssDir.toString(), "index-main.css"), cssContent.getBytes("UTF-8"));
            
            String replacement = "<link rel=\"stylesheet\" href=\"/css/index-main.css\">";
            content = content.substring(0, styleStart1) + replacement + content.substring(styleEnd1 + 8);
        }

        // 2. Extract second <style> block
        int styleStart2 = content.indexOf("<style>");
        int styleEnd2 = content.indexOf("</style>", styleStart2);
        if (styleStart2 != -1 && styleEnd2 != -1) {
            String cssContent = content.substring(styleStart2 + 7, styleEnd2).trim();
            Path cssDir = Paths.get(base, "css");
            Files.write(Paths.get(cssDir.toString(), "index-components.css"), cssContent.getBytes("UTF-8"));
            
            String replacement = "<link rel=\"stylesheet\" href=\"/css/index-components.css\">";
            content = content.substring(0, styleStart2) + replacement + content.substring(styleEnd2 + 8);
        }
        
        // 3. Extract <script type="module"> block
        int scriptStart = content.indexOf("<script type=\"module\">");
        int scriptEnd = content.indexOf("</script>", scriptStart);
        if (scriptStart != -1 && scriptEnd != -1) {
            String jsContent = content.substring(scriptStart + 22, scriptEnd).trim();
            Path jsDir = Paths.get(base, "js");
            Files.createDirectories(jsDir);
            Files.write(Paths.get(jsDir.toString(), "index-client.js"), jsContent.getBytes("UTF-8"));
            
            String replacement = "<script type=\"module\" src=\"/js/index-client.js\"></script>";
            content = content.substring(0, scriptStart) + replacement + content.substring(scriptEnd + 9);
        }
        
        Files.write(indexPath, content.getBytes("UTF-8"));
        System.out.println("Done extracting JS and CSS from Index.html");
    }
}
