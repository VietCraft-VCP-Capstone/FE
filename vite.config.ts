import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    server: {
        port: 3000,
        proxy: {
            '/api': {
                target: 'http://localhost:8080',
                changeOrigin: true,
                secure: false,
            },
            // Ảnh /uploads chỉ nằm trên ổ đĩa máy chủ, máy dev không có: lấy thẳng từ web thật (chỉ khi chạy dev, bản build không dùng).
            '/uploads': {
                target: 'https://vietcraft.id.vn',
                changeOrigin: true,
            },
        }
    }
})
