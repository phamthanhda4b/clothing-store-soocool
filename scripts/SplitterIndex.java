import java.io.*;
import java.nio.file.*;

public class SplitterIndex {
    public static void main(String[] args) throws Exception {
        String base = "e:/Nhóm 23_VintFashion/clothing-store/src/main/resources/META-INF/resources";
        Path indexPath = Paths.get(base, "Index.html");
        String content = new String(Files.readAllBytes(indexPath), "UTF-8");

        extract(indexPath, base, "auth", "<div id=\"authModal\"", "<div id=\"productDetailModal\"");
        extract(indexPath, base, "productDetail", "<div id=\"productDetailModal\"", "<main id=\"storeFront\">");
        extract(indexPath, base, "hero", "<section class=\"hero\">", "<section class=\"container\" id=\"products\">");
        extract(indexPath, base, "products", "<section class=\"container\" id=\"products\">", "</main>");
        extract(indexPath, base, "checkout", "<div id=\"checkoutPage\"", "<div class=\"cart-sidebar\" id=\"cartSidebar\">");
        extract(indexPath, base, "cart", "<div class=\"cart-sidebar\" id=\"cartSidebar\">", "<div id=\"historyModal\"");
        extract(indexPath, base, "history", "<div id=\"historyModal\"", "<footer>");
    }

    static void extract(Path indexPath, String base, String name, String startTag, String endTag) throws Exception {
        String content = new String(Files.readAllBytes(indexPath), "UTF-8"); // read latest
        int start = content.indexOf(startTag);
        if (start == -1) { System.out.println("Not found start: " + startTag); return; }
        
        int end = content.indexOf(endTag, start);
        if (end == -1) { System.out.println("Not found end: " + endTag + " for " + name); return; }
        
        String sectionHtml = content.substring(start, end);
        
        Path dir = Paths.get(base, "features", name);
        Files.createDirectories(dir);
        Files.write(Paths.get(dir.toString(), name + ".html"), sectionHtml.trim().getBytes("UTF-8"));
        Files.write(Paths.get(dir.toString(), name + ".css"), ("/* CSS for " + name + " */\n").getBytes("UTF-8"));
        
        String replacement = "\n    <!-- " + name + " component -->\n    <div data-include=\"/features/" + name + "/" + name + ".html\"></div>\n    " + endTag;
        
        content = content.substring(0, start) + replacement + content.substring(end + endTag.length());
        
        // add css link if not exists
        String cssLink = "<link rel=\"stylesheet\" href=\"/features/" + name + "/" + name + ".css\">\n";
        if (!content.contains(cssLink)) {
            content = content.replace("</head>", "    " + cssLink + "</head>");
        }
        
        // Also add component loader script if not exists
        String scriptLoader = "<script src=\"/js/component-loader.js\"></script>\n";
        if (!content.contains("component-loader.js")) {
            content = content.replace("</head>", "    " + scriptLoader + "</head>");
        }
        
        Files.write(indexPath, content.getBytes("UTF-8"));
        System.out.println("Extracted: " + name);
    }
}
