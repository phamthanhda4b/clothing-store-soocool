import java.io.*;
import java.nio.file.*;
import java.util.regex.*;

public class Splitter {
    public static void main(String[] args) throws Exception {
        String base = "e:/Nhóm 23_VintFashion/clothing-store/src/main/resources/META-INF/resources";
        Path adminPath = Paths.get(base, "Admin.html");
        String content = new String(Files.readAllBytes(adminPath), "UTF-8");

        // The JS loader
        String loader = "window.loadComponents = async function() {\n" +
            "    const includes = document.querySelectorAll('[data-include]');\n" +
            "    for (let el of includes) {\n" +
            "        try {\n" +
            "            const resp = await fetch(el.getAttribute('data-include') + '?v=' + new Date().getTime());\n" +
            "            if (resp.ok) {\n" +
            "                el.innerHTML = await resp.text();\n" +
            "            }\n" +
            "        } catch (e) { console.error('Error', e); }\n" +
            "    }\n" +
            "};";
        Files.write(Paths.get(base, "js", "component-loader.js"), loader.getBytes("UTF-8"));

        // Match <div class="page" id="page-X"> ... </div>
        Pattern p = Pattern.compile("(?s)<div class=\"page(?: active)?\" id=\"page-([a-zA-Z0-9_-]+)\">(.*?)<!-- [A-Z]+ -->\\s*<div class=\"page", Pattern.MULTILINE);
        
        // Wait, the regex is too brittle. Let's use simpler string manipulation.
        // Or better, I can just use Java's indexof.
        
        String[] sections = {"dashboard", "products", "categories", "employees", "customers", 
                             "suppliers", "promotions", "invoice", "search", "warehouse", 
                             "returns", "leaderboard", "accounts"};
        
        String newContent = content;
        StringBuilder links = new StringBuilder();
        
        for (String sec : sections) {
            String startMarker = "id=\"page-" + sec + "\">";
            int startIdx = newContent.indexOf(startMarker);
            if (startIdx == -1) continue;
            startIdx += startMarker.length();
            
            // find the end of this div. We can cheat by finding the next "<!-- " which marks the next section,
            // or we know that it's just before "</div>\n\n                <!-- "
            int endIdx = newContent.indexOf("</div>\n\n                <!-- ", startIdx);
            if (endIdx == -1) {
                endIdx = newContent.indexOf("</div>\n\n            </div><!-- end main-content -->", startIdx);
            }
            if (endIdx == -1) {
                endIdx = newContent.indexOf("                </div>\n\n                <!-- ", startIdx); // some formatting diffs
            }
            if (endIdx == -1) continue;
            
            String innerHtml = newContent.substring(startIdx, endIdx);
            
            Path dir = Paths.get(base, "admin", sec);
            Files.createDirectories(dir);
            Files.write(Paths.get(dir.toString(), sec + ".html"), innerHtml.trim().getBytes("UTF-8"));
            Files.write(Paths.get(dir.toString(), sec + ".css"), ("/* CSS for " + sec + " */\n").getBytes("UTF-8"));
            
            String replacement = "\n                    <!-- " + sec + " component -->\n";
            newContent = newContent.substring(0, startIdx) + replacement + newContent.substring(endIdx);
            
            links.append("    <link rel=\"stylesheet\" href=\"/admin/").append(sec).append("/").append(sec).append(".css\">\n");
        }
        
        // Replace <div class="page" id="page-X"> with data-include
        for (String sec : sections) {
            newContent = newContent.replace("<div class=\"page active\" id=\"page-" + sec + "\">", 
                "<div class=\"page active\" id=\"page-" + sec + "\" data-include=\"/admin/" + sec + "/" + sec + ".html\">");
            newContent = newContent.replace("<div class=\"page\" id=\"page-" + sec + "\">", 
                "<div class=\"page\" id=\"page-" + sec + "\" data-include=\"/admin/" + sec + "/" + sec + ".html\">");
        }
        
        // Inject links and script
        String script = "    <script src=\"/js/component-loader.js\"></script>\n";
        newContent = newContent.replace("</head>", links.toString() + script + "</head>");
        
        Files.write(adminPath, newContent.getBytes("UTF-8"));
    }
}
