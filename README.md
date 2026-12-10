# Vibely - Mini Social Media Platform

A full stack social media app built for the **CodeAlpha Full Stack Development Internship (Task 2)**.

## Features

- User registration and login (JWT authentication, hashed passwords)
- User profiles with name, bio, avatar and post/follower/following counts
- Create and delete posts
- Like and unlike posts
- Comment on posts and delete comments
- Follow and unfollow system with followers and following lists
- "For You" feed and "Following" feed
- Find People page with search and suggestions

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** SQLite (better-sqlite3) with tables for users, posts, comments, likes and follows
- **Security:** bcryptjs (password hashing), JSON Web Tokens

## Run Locally

1. Clone the repository and open the folder:

   ```
   git clone https://github.com/arsalan-ayub786/CodeAlpha_SocialMediaPlatform.git
   cd CodeAlpha_SocialMediaPlatform
   ```

2. Install dependencies:

   ```
   npm install
   ```

3. Create a `.env` file (copy `.env.example`) and set your values:

   ```
   PORT=4000
   JWT_SECRET=your_secret_key_here
   ```

4. Start the server:

   ```
   npm start
   ```

5. Open `http://localhost:4000` in your browser and create an account.

The database (`social.db`) is created automatically on the first run.

## API Endpoints

All endpoints except register and login need a login token.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login with email or username |
| GET | `/api/auth/me` | Current user |
| GET | `/api/posts` | Feed (`?feed=following`, `?user=username`) |
| POST | `/api/posts` | Create a post |
| DELETE | `/api/posts/:id` | Delete own post |
| POST | `/api/posts/:id/like` | Like or unlike a post |
| GET | `/api/posts/:id/comments` | Comments of a post |
| POST | `/api/posts/:id/comments` | Add a comment |
| DELETE | `/api/comments/:id` | Delete a comment |
| GET | `/api/users/:username` | User profile |
| PUT | `/api/users/me` | Update own name and bio |
| POST | `/api/users/:username/follow` | Follow or unfollow |
| GET | `/api/users/:username/followers` | Followers list |
| GET | `/api/users/:username/following` | Following list |
| GET | `/api/users/search?q=` | Search users |
| GET | `/api/users/suggestions` | People you may like |

## Project Structure

```
CodeAlpha_SocialMediaPlatform/
├── middleware/auth.js
├── routes/ (auth.js, posts.js, comments.js, users.js)
├── public/ (HTML pages, css, js)
├── db.js
├── server.js
└── package.json
```

## Author

**Muhammad Arsalan Ayub**