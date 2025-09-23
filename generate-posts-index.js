const fs = require('fs');
const path = require('path');
const matter = require('gray-matter'); // Cần cài đặt gray-matter

const postsDirectory = path.join(__dirname, '_posts');
const outputFilePath = path.join(__dirname, 'posts-index.json'); // Lưu vào thư mục gốc

async function generatePostsIndex() {
    try {
        if (!fs.existsSync(postsDirectory)) {
            console.warn(`Thư mục '_posts' không tồn tại tại: ${postsDirectory}. Tạo file 'posts-index.json' rỗng.`);
            fs.writeFileSync(outputFilePath, JSON.stringify([], null, 2));
            return;
        }

        const filenames = fs.readdirSync(postsDirectory);
        const posts = [];

        for (const filename of filenames) {
            if (filename.endsWith('.md')) {
                const filePath = path.join(postsDirectory, filename);
                const fileContent = fs.readFileSync(filePath, 'utf8');
                const { data } = matter(fileContent); // 'data' chứa front matter (YAML)

                // Kiểm tra các trường cần thiết
                if (data.title && data.date && data.slug) {
                    posts.push({
                        title: data.title,
                        slug: data.slug,
                        date: data.date,
                        description: data.description || '', // Mặc định rỗng nếu không có
                        filename: filename // Lưu tên file để fetch nội dung sau này
                    });
                } else {
                    console.warn(`Bỏ qua file ${filename} do thiếu trường title, date hoặc slug trong front matter.`);
                }
            }
        }

        // Ghi mảng posts vào posts-index.json
        fs.writeFileSync(outputFilePath, JSON.stringify(posts, null, 2));
        console.log(`Đã tạo thành công ${posts.length} bài viết trong posts-index.json`);

    } catch (error) {
        console.error('Lỗi khi tạo posts-index.json:', error);
        // Đảm bảo file vẫn được tạo ngay cả khi có lỗi để tránh lỗi build Netlify
        fs.writeFileSync(outputFilePath, JSON.stringify([], null, 2));
    }
}

generatePostsIndex();