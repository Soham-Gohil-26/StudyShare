"""
StudyShare — Simple Flask Backend
Run with: python app.py
Docs    : http://localhost:5000
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import uuid
from datetime import datetime

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# ─────────────────────────────────────────────
#  IN-MEMORY STORES
# ─────────────────────────────────────────────
users    = {}   # token → user dict
resources = [   # pre-loaded dummy resources
    {
        "id": 1,
        "title": "Calculus III — Complete Notes",
        "type": "PDF",
        "subject": "Mathematics",
        "year": 2,
        "description": "Comprehensive notes covering multivariable calculus, vector fields, and integration theorems.",
        "tags": ["calculus", "notes", "math"],
        "downloadCount": 1247,
        "likeCount": 89,
        "bookmarkCount": 56,
        "viewCount": 3421,
        "createdAt": "2025-03-01T10:00:00",
        "uploader": {"id": 99, "name": "Priya Mehta", "college": "IIT Bombay"},
        "likedByCurrentUser": False,
        "bookmarkedByCurrentUser": False,
    },
    {
        "id": 2,
        "title": "DSA Cheat Sheet — Top 100 Problems",
        "type": "PDF",
        "subject": "Computer Science",
        "year": 3,
        "description": "A curated list of must-solve DSA problems categorised by topic with time/space complexity.",
        "tags": ["dsa", "algorithms", "interview"],
        "downloadCount": 892,
        "likeCount": 134,
        "bookmarkCount": 72,
        "viewCount": 2100,
        "createdAt": "2025-03-10T14:00:00",
        "uploader": {"id": 100, "name": "Arjun Kapoor", "college": "BITS Pilani"},
        "likedByCurrentUser": False,
        "bookmarkedByCurrentUser": False,
    },
    {
        "id": 3,
        "title": "Quantum Mechanics — Lecture Slides",
        "type": "NOTE",
        "subject": "Physics",
        "year": 3,
        "description": "Full set of lecture slides from the Quantum Mechanics course. Covers Schrödinger equation and quantum states.",
        "tags": ["quantum", "physics", "slides"],
        "downloadCount": 567,
        "likeCount": 61,
        "bookmarkCount": 33,
        "viewCount": 1500,
        "createdAt": "2025-02-20T09:30:00",
        "uploader": {"id": 101, "name": "Sneha Verma", "college": "IISc Bangalore"},
        "likedByCurrentUser": False,
        "bookmarkedByCurrentUser": False,
    },
    {
        "id": 4,
        "title": "Organic Chemistry Reaction Map",
        "type": "IMAGE",
        "subject": "Chemistry",
        "year": 2,
        "description": "Visual mind map of all major organic chemistry reactions — perfect for quick revision.",
        "tags": ["chemistry", "organic", "reactions"],
        "downloadCount": 423,
        "likeCount": 55,
        "bookmarkCount": 28,
        "viewCount": 980,
        "createdAt": "2025-03-25T11:00:00",
        "uploader": {"id": 102, "name": "Aditya Rao", "college": "NIT Trichy"},
        "likedByCurrentUser": False,
        "bookmarkedByCurrentUser": False,
    },
    {
        "id": 5,
        "title": "System Design Interview Prep",
        "type": "PDF",
        "subject": "Computer Science",
        "year": 4,
        "description": "Complete guide for cracking system design interviews. Covers scalability, databases, caching.",
        "tags": ["system-design", "interview"],
        "downloadCount": 1105,
        "likeCount": 177,
        "bookmarkCount": 91,
        "viewCount": 3100,
        "createdAt": "2025-03-27T08:00:00",
        "uploader": {"id": 105, "name": "Ananya Singh", "college": "IIIT Hyderabad"},
        "likedByCurrentUser": False,
        "bookmarkedByCurrentUser": False,
    },
]

comments  = {}   # resource_id → list of comment dicts
likes     = {}   # resource_id → set of user_ids
bookmarks = {}   # user_id     → set of resource_ids
next_id   = 6    # auto-increment for new resources


# ─────────────────────────────────────────────
#  HELPERS
# ─────────────────────────────────────────────
def make_token():
    return str(uuid.uuid4())

def get_user_from_token():
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        token = auth[7:]
        return users.get(token)
    return None

def user_to_dict(u):
    return {
        "id":            u["id"],
        "name":          u["name"],
        "email":         u["email"],
        "college":       u.get("college", ""),
        "year":          u.get("year", 1),
        "bio":           u.get("bio", ""),
        "avatarUrl":     u.get("avatarUrl"),
        "uploadCount":   sum(1 for r in resources if r["uploader"]["id"] == u["id"]),
        "downloadCount": 0,
        "likeCount":     0,
        "createdAt":     u.get("createdAt", datetime.utcnow().isoformat()),
    }

def resource_with_flags(r, user):
    uid = user["id"] if user else None
    rid = r["id"]
    return {
        **r,
        "likedByCurrentUser":      uid in likes.get(rid, set()),
        "bookmarkedByCurrentUser": rid in bookmarks.get(uid, set()),
    }

def now_iso():
    return datetime.utcnow().isoformat()


# ─────────────────────────────────────────────
#  AUTH
# ─────────────────────────────────────────────
@app.route("/api/auth/register", methods=["POST"])
def register():
    global next_id
    data = request.get_json(force=True) or {}
    email = data.get("email", "demo@studyshare.com")
    name  = data.get("name") or email.split("@")[0].replace(".", " ").title()

    token = make_token()
    uid   = next_id
    next_id += 1

    user = {
        "id":        uid,
        "name":      name,
        "email":     email,
        "college":   data.get("college", "Demo University"),
        "year":      int(data.get("year", 1)),
        "bio":       "",
        "avatarUrl": None,
        "createdAt": now_iso(),
    }
    users[token] = user

    return jsonify({"token": token, "user": user_to_dict(user)}), 201


@app.route("/api/auth/login", methods=["POST"])
def login():
    global next_id
    data  = request.get_json(force=True) or {}
    email = data.get("email", "demo@studyshare.com")
    name  = email.split("@")[0].replace(".", " ").title()

    token = make_token()
    uid   = next_id
    next_id += 1

    user = {
        "id":        uid,
        "name":      name,
        "email":     email,
        "college":   "Demo University",
        "year":      2,
        "bio":       "",
        "avatarUrl": None,
        "createdAt": now_iso(),
    }
    users[token] = user

    return jsonify({"token": token, "user": user_to_dict(user)}), 200


@app.route("/api/auth/me", methods=["GET"])
def me():
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    return jsonify(user_to_dict(user)), 200


@app.route("/api/auth/refresh", methods=["POST"])
def refresh():
    user = get_user_from_token()
    if not user:
        # For demo: just issue a fresh token for any call
        data  = request.get_json(force=True) or {}
        email = "demo@studyshare.com"
        uid   = 0
        user  = {"id": uid, "name": "Demo User", "email": email, "college": "", "year": 1, "bio": "", "avatarUrl": None, "createdAt": now_iso()}

    new_token = make_token()
    users[new_token] = user
    return jsonify({"token": new_token, "user": user_to_dict(user)}), 200


@app.route("/api/auth/logout", methods=["POST"])
def logout():
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        users.pop(auth[7:], None)
    return jsonify({"message": "Logged out"}), 200


# ─────────────────────────────────────────────
#  RESOURCES
# ─────────────────────────────────────────────
@app.route("/api/resources", methods=["GET"])
def list_resources():
    user = get_user_from_token()
    result = list(resources)

    # Filters
    q           = request.args.get("q", "").lower()
    subject     = request.args.get("subject", "").lower()
    rtype       = request.args.get("type", "")
    year        = request.args.get("year", "")
    uploader_id = request.args.get("uploaderId", "")
    sort        = request.args.get("sort", "newest")
    page        = int(request.args.get("page", 0))
    size        = int(request.args.get("size", 9))

    if q:
        result = [r for r in result if
                  q in r["title"].lower() or
                  q in r.get("description", "").lower() or
                  q in r["subject"].lower() or
                  any(q in t for t in r.get("tags", []))]

    if subject:
        result = [r for r in result if r["subject"].lower() == subject]

    if rtype:
        types = [t.upper() for t in rtype.split(",")]
        result = [r for r in result if r["type"].upper() in types]

    if year:
        result = [r for r in result if str(r.get("year")) == str(year)]

    if uploader_id:
        result = [r for r in result if str(r["uploader"]["id"]) == str(uploader_id)]

    # Sort
    if sort in ("popular", "downloads"):
        result.sort(key=lambda r: r["downloadCount"], reverse=True)
    elif sort == "liked":
        result.sort(key=lambda r: r["likeCount"], reverse=True)
    else:
        result.sort(key=lambda r: r["createdAt"], reverse=True)

    total   = len(result)
    content = result[page * size: (page + 1) * size]
    content = [resource_with_flags(r, user) for r in content]

    return jsonify({
        "content":       content,
        "totalElements": total,
        "totalPages":    (total + size - 1) // size,
        "number":        page,
    }), 200


@app.route("/api/resources/trending", methods=["GET"])
def trending():
    user  = get_user_from_token()
    limit = int(request.args.get("limit", 5))
    top   = sorted(resources, key=lambda r: r["downloadCount"], reverse=True)[:limit]
    return jsonify([resource_with_flags(r, user) for r in top]), 200


@app.route("/api/resources/<int:rid>", methods=["GET"])
def get_resource(rid):
    user = get_user_from_token()
    r = next((x for x in resources if x["id"] == rid), None)
    if not r:
        return jsonify({"message": "Resource not found"}), 404
    r["viewCount"] = r.get("viewCount", 0) + 1
    return jsonify(resource_with_flags(r, user)), 200


@app.route("/api/resources", methods=["POST"])
def upload_resource():
    global next_id
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401

    # Accept both JSON and multipart form
    if request.content_type and "application/json" in request.content_type:
        data = request.get_json(force=True) or {}
    else:
        data = request.form.to_dict()

    tags_raw = data.get("tags", "")
    tags = [t.strip() for t in tags_raw.split(",") if t.strip()] if tags_raw else []

    new_resource = {
        "id":            next_id,
        "title":         data.get("title", "Untitled Resource"),
        "type":          data.get("type", "PDF").upper(),
        "subject":       data.get("subject", "General"),
        "year":          int(data.get("year") or 1),
        "description":   data.get("description", ""),
        "tags":          tags,
        "url":           data.get("url") or None,
        "downloadCount": 0,
        "likeCount":     0,
        "bookmarkCount": 0,
        "viewCount":     0,
        "createdAt":     now_iso(),
        "uploader":      {"id": user["id"], "name": user["name"], "college": user.get("college", "")},
        "likedByCurrentUser":      False,
        "bookmarkedByCurrentUser": False,
    }
    resources.insert(0, new_resource)
    next_id += 1
    return jsonify(new_resource), 201


@app.route("/api/resources/<int:rid>", methods=["PUT"])
def update_resource(rid):
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    r = next((x for x in resources if x["id"] == rid), None)
    if not r:
        return jsonify({"message": "Not found"}), 404
    data = request.get_json(force=True) or {}
    r.update({k: v for k, v in data.items() if k not in ("id", "uploader", "createdAt")})
    return jsonify(r), 200


@app.route("/api/resources/<int:rid>", methods=["DELETE"])
def delete_resource(rid):
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    global resources
    resources = [r for r in resources if r["id"] != rid]
    return jsonify({"message": "Deleted"}), 200


@app.route("/api/resources/<int:rid>/download", methods=["GET"])
def download_resource(rid):
    return jsonify({"message": "Download endpoint — attach real file storage to serve files."}), 200


# ─────────────────────────────────────────────
#  LIKES
# ─────────────────────────────────────────────
@app.route("/api/resources/<int:rid>/likes", methods=["POST"])
def like(rid):
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    likes.setdefault(rid, set()).add(user["id"])
    r = next((x for x in resources if x["id"] == rid), None)
    if r:
        r["likeCount"] = len(likes[rid])
    return jsonify({"message": "Liked"}), 200


@app.route("/api/resources/<int:rid>/likes", methods=["DELETE"])
def unlike(rid):
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    likes.get(rid, set()).discard(user["id"])
    r = next((x for x in resources if x["id"] == rid), None)
    if r:
        r["likeCount"] = len(likes.get(rid, set()))
    return jsonify({"message": "Unliked"}), 200


@app.route("/api/resources/<int:rid>/likes/count", methods=["GET"])
def like_count(rid):
    return jsonify(len(likes.get(rid, set()))), 200


@app.route("/api/resources/<int:rid>/likes/me", methods=["GET"])
def has_liked(rid):
    user = get_user_from_token()
    if not user:
        return jsonify(False), 200
    return jsonify(user["id"] in likes.get(rid, set())), 200


# ─────────────────────────────────────────────
#  BOOKMARKS
# ─────────────────────────────────────────────
@app.route("/api/bookmarks", methods=["POST"])
def add_bookmark():
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    data = request.get_json(force=True) or {}
    rid  = int(data.get("resourceId", 0))
    bookmarks.setdefault(user["id"], set()).add(rid)
    r = next((x for x in resources if x["id"] == rid), None)
    if r:
        r["bookmarkCount"] = sum(1 for s in bookmarks.values() if rid in s)
    return jsonify({"message": "Bookmarked"}), 201


@app.route("/api/bookmarks/<int:rid>", methods=["DELETE"])
def remove_bookmark(rid):
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    bookmarks.get(user["id"], set()).discard(rid)
    r = next((x for x in resources if x["id"] == rid), None)
    if r:
        r["bookmarkCount"] = sum(1 for s in bookmarks.values() if rid in s)
    return jsonify({"message": "Removed"}), 200


@app.route("/api/bookmarks", methods=["GET"])
def list_bookmarks():
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    bk_ids = bookmarks.get(user["id"], set())
    result = [resource_with_flags(r, user) for r in resources if r["id"] in bk_ids]
    return jsonify(result), 200


@app.route("/api/bookmarks/<int:rid>/exists", methods=["GET"])
def has_bookmark(rid):
    user = get_user_from_token()
    if not user:
        return jsonify(False), 200
    return jsonify(rid in bookmarks.get(user["id"], set())), 200


# ─────────────────────────────────────────────
#  COMMENTS
# ─────────────────────────────────────────────
@app.route("/api/resources/<int:rid>/comments", methods=["GET"])
def list_comments(rid):
    return jsonify(comments.get(rid, [])), 200


@app.route("/api/resources/<int:rid>/comments", methods=["POST"])
def add_comment(rid):
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    data = request.get_json(force=True) or {}
    text = data.get("text", "").strip()
    if not text:
        return jsonify({"message": "Comment cannot be empty"}), 400

    comment = {
        "id":        int(datetime.utcnow().timestamp() * 1000),
        "text":      text,
        "createdAt": now_iso(),
        "user":      {"id": user["id"], "name": user["name"]},
    }
    comments.setdefault(rid, []).append(comment)
    return jsonify(comment), 201


@app.route("/api/resources/<int:rid>/comments/<int:cid>", methods=["DELETE"])
def delete_comment(rid, cid):
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    comments[rid] = [c for c in comments.get(rid, []) if c["id"] != cid]
    return jsonify({"message": "Deleted"}), 200


# ─────────────────────────────────────────────
#  USERS
# ─────────────────────────────────────────────
@app.route("/api/users/<int:uid>", methods=["GET"])
def get_user(uid):
    user = next((u for u in users.values() if u["id"] == uid), None)
    if not user:
        # Return a placeholder for demo
        return jsonify({
            "id": uid, "name": "Demo User", "college": "Demo University",
            "year": 2, "bio": "", "uploadCount": 0, "downloadCount": 0, "likeCount": 0,
            "createdAt": now_iso(),
        }), 200
    return jsonify(user_to_dict(user)), 200


@app.route("/api/users/<int:uid>", methods=["PUT"])
def update_user(uid):
    token_user = get_user_from_token()
    if not token_user:
        return jsonify({"message": "Unauthorized"}), 401
    data = request.get_json(force=True) or {}
    token_user.update({k: v for k, v in data.items() if k not in ("id", "createdAt")})
    return jsonify(user_to_dict(token_user)), 200


@app.route("/api/users/<int:uid>/password", methods=["PUT"])
def change_password(uid):
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    # Demo: accept anything
    return jsonify({"message": "Password updated"}), 200


@app.route("/api/users/<int:uid>/avatar", methods=["POST"])
def upload_avatar(uid):
    user = get_user_from_token()
    if not user:
        return jsonify({"message": "Unauthorized"}), 401
    return jsonify({"message": "Avatar upload not stored in demo mode"}), 200


@app.route("/api/users/<int:uid>/stats", methods=["GET"])
def user_stats(uid):
    return jsonify({"uploads": 3, "downloads": 47, "likes": 12}), 200


@app.route("/api/users/<int:uid>", methods=["DELETE"])
def delete_user(uid):
    token_user = get_user_from_token()
    if not token_user:
        return jsonify({"message": "Unauthorized"}), 401
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        users.pop(auth[7:], None)
    return jsonify({"message": "Account deleted"}), 200


# ─────────────────────────────────────────────
#  DASHBOARD
# ─────────────────────────────────────────────
@app.route("/api/dashboard/stats", methods=["GET"])
def dashboard_stats():
    user = get_user_from_token()
    uid  = user["id"] if user else None
    my_resources = [r for r in resources if uid and r["uploader"]["id"] == uid]
    bk_count     = len(bookmarks.get(uid, set())) if uid else 0
    return jsonify({
        "uploads":   len(my_resources),
        "downloads": sum(r["downloadCount"] for r in my_resources),
        "likes":     sum(r["likeCount"]     for r in my_resources),
        "bookmarks": bk_count,
    }), 200


@app.route("/api/dashboard/activity", methods=["GET"])
def dashboard_activity():
    return jsonify([]), 200


@app.route("/api/dashboard/chart-data", methods=["GET"])
def dashboard_chart():
    period = request.args.get("period", "week")
    DATA = {
        "week":  {"labels": ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],  "uploads": [1,0,2,1,3,0,1],  "downloads": [24,18,45,30,62,15,38]},
        "month": {"labels": ["Week 1","Week 2","Week 3","Week 4"],        "uploads": [3,5,2,4],         "downloads": [120,200,145,310]},
        "year":  {"labels": ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
                  "uploads":   [2,3,5,4,6,3,1,2,4,7,5,3],
                  "downloads": [80,120,200,160,250,140,60,90,170,290,210,130]},
    }
    return jsonify(DATA.get(period, DATA["week"])), 200


@app.route("/api/dashboard/trending", methods=["GET"])
def dashboard_trending():
    user = get_user_from_token()
    top  = sorted(resources, key=lambda r: r["downloadCount"], reverse=True)[:5]
    return jsonify([resource_with_flags(r, user) for r in top]), 200


# ─────────────────────────────────────────────
#  ROOT
# ─────────────────────────────────────────────
@app.route("/")
def index():
    return jsonify({"message": "StudyShare Flask API is running ✅", "version": "1.0.0"}), 200


if __name__ == "__main__":
    print("=" * 50)
    print("  StudyShare Flask Backend")
    print("  Running at: http://localhost:5000")
    print("=" * 50)
    app.run(debug=True, port=5000)
