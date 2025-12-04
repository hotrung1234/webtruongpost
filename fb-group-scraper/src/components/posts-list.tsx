import React from 'react';

interface Post {
  id: string;
  text: string;
  link: string;
  timestamp: string;
  likes?: number;
  comments?: number;
}

interface PostsListProps {
  posts: Post[];
  includeLikes: boolean;
  includeComments: boolean;
}

const PostsList: React.FC<PostsListProps> = ({ posts, includeLikes, includeComments }) => {
  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <div key={post.id} className="p-4 bg-slate-700/50 rounded-lg">
          <p className="text-white">{post.text}</p>
          <div className="text-sm text-slate-400 mt-2">
            <span>{new Date(post.timestamp).toLocaleString()}</span>
            {includeLikes && post.likes !== undefined && <span> - Likes: {post.likes}</span>}
            {includeComments && post.comments !== undefined && <span> - Comments: {post.comments}</span>}
          </div>
          <a href={post.link} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
            View Post
          </a>
        </div>
      ))}
    </div>
  );
};

export default PostsList;
