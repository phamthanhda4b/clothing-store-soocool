import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

public class ReplacePaginationRobust2 {
    public static void main(String[] args) throws Exception {
        String dir = "e:\\Nhóm 23_VintFashion\\clothing-store\\src\\main\\resources\\META-INF\\resources\\js\\modules";
        
        Pattern pModule = Pattern.compile(
            "export function (render[A-Za-z]*Pagination)\\(\\)\\s*\\{[\\s\\S]*?el\\.innerHTML\\s*=\\s*`([\\s\\S]*?)`;\\s*\\}"
        );

        try (Stream<Path> paths = Files.walk(Paths.get(dir))) {
            paths.filter(Files::isRegularFile).filter(p -> p.toString().endsWith(".js")).forEach(path -> {
                try {
                    String content = Files.readString(path);
                    Matcher m = pModule.matcher(content);
                    StringBuffer sb = new StringBuffer();
                    boolean changed = false;
                    while (m.find()) {
                        String oldHtml = m.group(2);
                        if (oldHtml.contains("bi-chevron-left")) {
                            m.appendReplacement(sb, Matcher.quoteReplacement(m.group(0)));
                            continue; // Already updated
                        }
                        
                        Pattern pVar = Pattern.compile("onclick=\"(change[A-Za-z]*Page)\\(\\$?\\{([a-zA-Z0-9_]+)\\s*-");
                        Matcher mVar = pVar.matcher(oldHtml);
                        if (mVar.find()) {
                            String funcName = mVar.group(1);
                            String varName = mVar.group(2);
                            
                            String newHtml = "\n" +
                            "        <button class=\"page-btn\" onclick=\""+funcName+"(${"+varName+" - 1})\" ${"+varName+" === 1 ? 'disabled' : ''} title=\"Trang trước\">\n" +
                            "            <i class=\"bi bi-chevron-left\"></i>\n" +
                            "        </button>\n" +
                            "        <div class=\"page-info\" style=\"display:inline-flex; align-items:center; gap:4px;\">\n" +
                            "            <input type=\"number\" min=\"1\" max=\"${totalPages}\" value=\"${"+varName+"}\" \n" +
                            "                   class=\"page-input\"\n" +
                            "                   onkeydown=\"if(event.key==='Enter'){ const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ "+funcName+"(val); } else { this.value=${"+varName+"}; } }\"\n" +
                            "                   onblur=\"const val=parseInt(this.value); if(val>=1 && val<=${totalPages}){ "+funcName+"(val); } else { this.value=${"+varName+"}; }\" />\n" +
                            "            <span>/ ${totalPages}</span>\n" +
                            "        </div>\n" +
                            "        <button class=\"page-btn\" onclick=\""+funcName+"(${"+varName+" + 1})\" ${"+varName+" >= totalPages ? 'disabled' : ''} title=\"Trang sau\">\n" +
                            "            <i class=\"bi bi-chevron-right\"></i>\n" +
                            "        </button>\n" +
                            "    ";
                            
                            String prefix = m.group(0).substring(0, m.group(0).indexOf(m.group(2)));
                            m.appendReplacement(sb, Matcher.quoteReplacement(prefix + newHtml + "`;\n}"));
                            changed = true;
                        } else {
                            m.appendReplacement(sb, Matcher.quoteReplacement(m.group(0)));
                        }
                    }
                    m.appendTail(sb);
                    if (changed) {
                        Files.writeString(path, sb.toString());
                        System.out.println("Updated robustly 2: " + path.getFileName());
                    }
                } catch (Exception e) {
                    e.printStackTrace();
                }
            });
        }
    }
}
