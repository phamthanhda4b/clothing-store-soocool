import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

public class ReplacePaginationInput {
    public static void main(String[] args) throws Exception {
        String dir = "e:\\Nhóm 23_VintFashion\\clothing-store\\src\\main\\resources\\META-INF\\resources\\js\\modules";
        String clientJs = "e:\\Nhóm 23_VintFashion\\clothing-store\\src\\main\\resources\\META-INF\\resources\\js\\index-client.js";

        // Regex for the admin pagination
        Pattern pModule = Pattern.compile(
            "<span class=\"page-info\">\\$\\{([a-zA-Z0-9_]+)\\} / \\$\\{totalPages\\}</span>"
        );

        try (Stream<Path> paths = Files.walk(Paths.get(dir))) {
            paths.filter(Files::isRegularFile).filter(p -> p.toString().endsWith(".js")).forEach(path -> {
                try {
                    String content = Files.readString(path);
                    Matcher m = pModule.matcher(content);
                    StringBuffer sb = new StringBuffer();
                    while (m.find()) {
                        String varName = m.group(1);
                        // Find the function name by looking back. Let's just find the function name from the page-btn.
                        Pattern pFunc = Pattern.compile("onclick=\"([a-zA-Z0-9_]+)\\(");
                        Matcher mFunc = pFunc.matcher(content);
                        String funcName = "changePage"; // fallback
                        if (mFunc.find()) {
                            funcName = mFunc.group(1);
                        }
                        
                        // We need the precise function name. Let's extract it from the context near the match.
                        // For simplicity, we can just replace the span with the input, and use the correct function.
                        // Let's actually look back 200 chars.
                        int start = Math.max(0, m.start() - 200);
                        String context = content.substring(start, m.end());
                        Matcher mFunc2 = pFunc.matcher(context);
                        if(mFunc2.find()) {
                            funcName = mFunc2.group(1);
                        }
                        
                        String newHtml = "<div class=\"page-info\" style=\"display:inline-flex; align-items:center; gap:4px;\">\n" +
                                         "            <input type=\"number\" min=\"1\" max=\"${totalPages}\" value=\"${" + varName + "}\" \n" +
                                         "                   class=\"page-input\"\n" +
                                         "                   onkeydown=\"if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=\\${totalPages}){ " + funcName + "(val); } else { this.value=\\${" + varName + "}; } }\"\n" +
                                         "                   onblur=\"const val=parseInt(this.value); if(val>=1 && val<=\\${totalPages}){ " + funcName + "(val); } else { this.value=\\${" + varName + "}; }\" />\n" +
                                         "            <span>/ ${totalPages}</span>\n" +
                                         "        </div>";
                        m.appendReplacement(sb, Matcher.quoteReplacement(newHtml));
                    }
                    m.appendTail(sb);
                    if(sb.length() > 0) {
                        Files.writeString(path, sb.toString());
                        System.out.println("Updated: " + path.getFileName());
                    }
                } catch (Exception e) {
                    e.printStackTrace();
                }
            });
        }

        // For index-client.js
        String content = Files.readString(Paths.get(clientJs));
        Pattern pClient = Pattern.compile(
            "<span class=\"page-info\">\\$\\{currentPage\\} / \\$\\{totalPages\\}</span>"
        );
        Matcher mClient = pClient.matcher(content);
        if (mClient.find()) {
            String newClientHtml = "<div class=\"page-info\" style=\"display:inline-flex; align-items:center; gap:4px;\">\n" +
                                   "                        <input type=\"number\" min=\"1\" max=\"${totalPages}\" value=\"${currentPage}\" \n" +
                                   "                               class=\"page-input\"\n" +
                                   "                               onkeydown=\"if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=\\${totalPages}){ changePage(val); } else { this.value=\\${currentPage}; } }\"\n" +
                                   "                               onblur=\"const val=parseInt(this.value); if(val>=1 && val<=\\${totalPages}){ changePage(val); } else { this.value=\\${currentPage}; }\" />\n" +
                                   "                        <span>/ ${totalPages}</span>\n" +
                                   "                    </div>";
            content = mClient.replaceFirst(Matcher.quoteReplacement(newClientHtml));
            Files.writeString(Paths.get(clientJs), content);
            System.out.println("Updated index-client.js");
        }
    }
}
