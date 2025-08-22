// .storybook/main.ts
import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: [
    "../*.stories.@(js|jsx|ts|tsx|mdx)", // 扫描项目根
    "../stories/**/*.stories.@(js|jsx|ts|tsx|mdx)", // 如果有单独 stories 文件夹
  ],
};
export default config;
