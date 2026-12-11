import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";

// Hiện câu trả lời của AI. Gemini hay trả lời dạng markdown: **chữ đậm** và dòng "- " / "* ".
// Không cài thư viện markdown, chỉ xử lý hai kiểu đó: **…** → chữ đậm, đầu dòng gạch → dấu "•".
export function BotText({ text }: { text: string }) {
  const lines = text.trim().split("\n");
  return (
    <View className="gap-1">
      {lines.map((line, index) => {
        const bullet = line.match(/^\s*[-*]\s+(.*)$/);
        const content = bullet ? bullet[1] : line;
        if (!content.trim()) return <View key={index} className="h-1" />; // dòng trống → khoảng cách nhỏ
        return (
          <View key={index} className={bullet ? "flex-row gap-1.5 pl-1" : undefined}>
            {bullet && <AppText>•</AppText>}
            <AppText className={bullet ? "flex-1" : undefined}>{renderBold(content)}</AppText>
          </View>
        );
      })}
    </View>
  );
}

// Tách "a **b** c" thành ["a ", <đậm>b</đậm>, " c"]. AppText lồng trong AppText giống <span> trong <p>.
function renderBold(line: string) {
  return line.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    // split với nhóm (…) giữ lại phần trong ngoặc ở vị trí lẻ: đó là phần cần in đậm
    i % 2 === 1 ? (
      <AppText key={i} style={{ fontFamily: "BeVietnamPro-SemiBold" }}>
        {part}
      </AppText>
    ) : (
      part
    ),
  );
}
