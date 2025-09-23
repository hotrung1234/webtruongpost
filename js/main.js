// Hàm để định dạng ngày
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('vi-VN', options);
}

// Hàm tải và hiển thị danh sách bài viết
async function loadPostsList() {
    const blogPostsContainer = document.getElementById('blog-posts-container');
    const latestPostsContainer = document.getElementById('latest-posts-container');
    if (!blogPostsContainer && !latestPostsContainer) return;

    try {
        // Tải file index.json chứa metadata của tất cả bài viết
        const response = await fetch('/posts-index.json'); // Netlify Build sẽ tạo file này
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const posts = await response.json();

        // Sắp xếp bài viết theo ngày mới nhất
        posts.sort((a, b) => new Date(b.date) - new Date(a.date));

        // Hàm tạo thẻ bài viết
        const createPostCard = (post) => {
            const postCard = document.createElement('div');
            postCard.className = 'post-card';
            postCard.innerHTML = `
                <h3><a href="post.html?slug=${post.slug}">${post.title}</a></h3>
                <p class="post-meta">Ngày đăng: ${formatDate(post.date)}</p>
                <p>${post.description || post.excerpt || ''}</p>
                <a href="post.html?slug=${post.slug}" class="read-more">Đọc thêm &rarr;</a>
            `;
            return postCard;
        };

        if (blogPostsContainer) {
            blogPostsContainer.innerHTML = ''; // Xóa thông báo "Đang tải..."
            posts.forEach(post => {
                blogPostsContainer.appendChild(createPostCard(post));
            });
        }

        if (latestPostsContainer) {
            latestPostsContainer.innerHTML = ''; // Xóa thông báo "Đang tải..."
            // Chỉ hiển thị 3 bài mới nhất cho trang chủ
            posts.slice(0, 3).forEach(post => {
                latestPostsContainer.appendChild(createPostCard(post));
            });
        }

    } catch (error) {
        console.error("Lỗi khi tải danh sách bài viết:", error);
        if (blogPostsContainer) blogPostsContainer.innerHTML = '<p>Không thể tải bài viết. Vui lòng thử lại sau.</p>';
        if (latestPostsContainer) latestPostsContainer.innerHTML = '<p>Không thể tải bài viết. Vui lòng thử lại sau.</p>';
    }
}

// Hàm tải và hiển thị chi tiết một bài viết
async function loadPostDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const slug = urlParams.get('slug'); // Lấy slug từ URL
    if (!slug) return;

    const postTitleElement = document.getElementById('post-detail-title');
    const postDateElement = document.getElementById('post-detail-date');
    const postContentElement = document.getElementById('post-detail-content');
    const postTitleMeta = document.getElementById('post-title-meta');

    if (!postTitleElement || !postDateElement || !postContentElement) return;

    try {
        // Tải file index.json để tìm metadata bài viết
        const indexResponse = await fetch('/posts-index.json');
        if (!indexResponse.ok) {
            throw new Error(`HTTP error! status: ${indexResponse.status}`);
        }
        const posts = await indexResponse.json();
        const postMetadata = posts.find(p => p.slug === slug);

        if (!postMetadata) {
            postTitleElement.textContent = 'Bài viết không tìm thấy';
            postContentElement.innerHTML = '<p>Bài viết bạn đang tìm không tồn tại.</p>';
            postTitleMeta.textContent = 'Bài viết không tìm thấy';
            return;
        }

        // Tải nội dung file Markdown của bài viết
        const postMarkdownPath = `/_posts/${postMetadata.filename}`; // filename được cung cấp từ posts-index.json
        const contentResponse = await fetch(postMarkdownPath);
        if (!contentResponse.ok) {
            throw new Error(`HTTP error! status: ${contentResponse.status}`);
        }
        const markdownContent = await contentResponse.text();

        // Cập nhật nội dung trang
        postTitleElement.textContent = postMetadata.title;
        postDateElement.textContent = formatDate(postMetadata.date);
        postTitleMeta.textContent = postMetadata.title + ' - Website của tôi';

        // Sử dụng marked.js để chuyển đổi Markdown sang HTML
        postContentElement.innerHTML = marked.parse(markdownContent);

    } catch (error) {
        console.error("Lỗi khi tải chi tiết bài viết:", error);
        postTitleElement.textContent = 'Lỗi tải bài viết';
        postContentElement.innerHTML = '<p>Không thể tải nội dung bài viết. Vui lòng thử lại sau.</p>';
        postTitleMeta.textContent = 'Lỗi tải bài viết';
    }
}

// Chạy các hàm tương ứng khi DOM đã tải xong
document.addEventListener('DOMContentLoaded', () => {
    if (document.body.classList.contains('home-page')) { // Có thể thêm class vào body để phân biệt trang
        //loadPostsList(); // Tải bài viết mới nhất cho trang chủ nếu cần
    } else if (window.location.pathname.includes('blog.html') || window.location.pathname === '/') {
        loadPostsList();
    } else if (window.location.pathname.includes('post.html')) {
        loadPostDetail();
    }
});

// Thêm class 'home-page' vào body của index.html để JS có thể nhận biết
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname === '/' || window.location.pathname.includes('index.html')) {
        document.body.classList.add('home-page');
        loadPostsList(); // Gọi để tải bài mới nhất cho trang chủ
    }
});