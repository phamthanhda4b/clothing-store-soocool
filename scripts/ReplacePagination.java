import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

public class ReplacePagination {
    public static void main(String[] args) throws Exception {
        String clientJs = "e:\\Nhóm 23_VintFashion\\clothing-store\\src\\main\\resources\\META-INF\\resources\\js\\index-client.js";
        String content = Files.readString(Paths.get(clientJs));
        Pattern pClient = Pattern.compile(
            "// Previous button[\\s\\S]*?// Next button[\\s\\S]*?pagHtml \\+= `<button class=\"page-btn \\$\\{currentPage === totalPages \\? 'disabled' : ''\\}\" onclick=\"changePage\\(\\$\\{currentPage \\+ 1\\}\\)\">❯</button>`;"
        );
        Matcher mClient = pClient.matcher(content);
        if (mClient.find()) {
            String newClientHtml = "pagHtml += `<button class=\"page-btn ${currentPage === 1 ? 'disabled' : ''}\" onclick=\"changePage(${currentPage - 1})\"><i class=\"bi bi-chevron-left\"></i></button>`;\n" +
            "                    pagHtml += `<span class=\"page-info\">${currentPage} / ${totalPages}</span>`;\n" +
            "                    pagHtml += `<button class=\"page-btn ${currentPage >= totalPages ? 'disabled' : ''}\" onclick=\"changePage(${currentPage + 1})\"><i class=\"bi bi-chevron-right\"></i></button>`;";
            content = mClient.replaceFirst(Matcher.quoteReplacement(newClientHtml));
            Files.writeString(Paths.get(clientJs), content);
            System.out.println("Updated index-client.js");
        }
    }
}
