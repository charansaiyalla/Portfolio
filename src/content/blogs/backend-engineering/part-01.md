# 01. Understanding Backend Engineering: What Is a Backend and Why Do We Need It?

Before starting backend engineering, let's first understand what a backend actually is, how it works, and why applications need it.

We use applications like Instagram every day. We like posts, upload images, send messages, and receive notifications. But what happens behind the scenes when we perform these actions?

That's where the backend comes in.

### What Is a Backend?

A backend is a server that listens for requests from clients, processes them, and sends back responses.

For example, when we open a website, our browser sends a request to a server. The server processes that request and returns the required data or content.

These requests can use different protocols, such as HTTP, WebSocket, or gRPC.

A backend can serve static files like HTML, CSS, JavaScript, and images. It can also receive data, perform operations, communicate with databases, and execute business logic.

In simple terms, the backend handles the operations that happen behind the scenes of an application.

### How Does a Backend Work?

Let's understand how a request travels from our browser to a backend server.

Imagine we have deployed a Node.js backend application on an AWS EC2 instance.

When someone visits our backend URL, the request passes through several components before reaching the actual application.

**1. DNS (Domain Name System)**

When we enter a domain name in our browser, DNS helps find the IP address associated with it.

For example, an A record maps a domain to an IPv4 address, while a CNAME record points one domain name to another.

Our backend domain might point to the public IP address of an AWS EC2 instance.

**2. AWS EC2 and Security Groups**

An EC2 instance is a virtual computer in AWS where we can deploy our backend application.

Before a request reaches the instance, it must pass through its firewall. AWS Security Groups control which incoming connections are allowed.

For example:

- Port 22 – SSH access.
- Port 80 – HTTP traffic.
- Port 443 – HTTPS traffic.

If the required port isn't allowed, the request gets blocked.

**3. Reverse Proxy — Nginx**

Once the request reaches the EC2 instance, it can pass through a reverse proxy such as Nginx.

A reverse proxy sits in front of application servers and forwards incoming requests to the appropriate destination.

For example, Nginx can listen for requests to our backend domain and forward them to the Node.js application running on `localhost:3001`.

It can also handle configurations such as redirecting HTTP traffic to HTTPS.

**4. Backend Application**

Finally, the request reaches our Node.js application.

A process manager like PM2 can help manage the application process and keep it running.

The backend processes the request, performs the required operations, and sends a response back to the browser.

So, the overall request flow looks like this:

Browser → DNS → AWS EC2 → Security Group → Nginx → Backend Application

That's how a request travels across the internet and reaches our backend server.

### Why Do We Need Backends?

Now, why can't we simply handle everything in the frontend?

Let's take Instagram as an example.

Imagine you like your friend's post. Your friend then receives a notification about it.

Behind the scenes, several things happen:

1. The frontend sends a request to the backend when you click Like.
2. The backend identifies the user who performed the action.
3. It saves the Like information in a database.
4. It identifies the owner of the post.
5. It triggers a notification for that user.

All these operations require information about different users and their activities.

The backend provides a centralized place to manage this shared data and handle actions between users.

If we simplify the main responsibility of a backend into one idea, it is data — receiving data, processing it, retrieving it, and storing it.

### How Does a Frontend Work?

To understand why backend logic cannot simply be moved into the frontend, let's first see how a frontend application works.

When we open a website, the browser requests resources from a frontend server, such as:

- HTML files for the page structure.
- CSS files for styling.
- JavaScript files for interactions.
- Images and fonts.

The browser downloads these resources and executes the JavaScript code on the user's device.

For example, when we click a button, the browser executes the associated JavaScript and performs the required action.

So, the key difference is:

- Frontend: The browser downloads and executes the application code.
- Backend: The server executes the application logic and processes requests.

### Why Can't We Write Backend Logic in the Frontend?

There are several important reasons why backend operations should run on a server rather than entirely inside a browser.

**1. Security Restrictions**

Browsers execute JavaScript inside a sandbox environment. This means frontend code has limited access to the user's operating system, file system, and other resources.

These restrictions protect users from potentially harmful website code.

Backend applications, on the other hand, can access server-side resources and environment variables according to their permissions. This makes them more suitable for handling sensitive operations.

**2. CORS (Cross-Origin Resource Sharing)**

Browsers enforce security rules when frontend JavaScript tries to access resources from a different origin.

For example, our frontend might run on `frontend.example.com`, while our backend API runs on `api.example.com`.

The backend needs to provide appropriate CORS headers to allow the frontend to access its resources.

This is another important part of frontend and backend communication.

**3. Database Connections**

Backend applications use database drivers to communicate with databases such as PostgreSQL, MySQL, and MongoDB.

They can also maintain reusable database connections through something called a Connection Pool.

Instead of creating and destroying a database connection for every request, the server maintains a pool of connections that can be reused.

This reduces unnecessary overhead and helps handle multiple requests efficiently.

We also shouldn't expose database credentials or unrestricted database access to frontend applications.

**4. Computing Power**

Users access applications through different devices. Some might have powerful computers, while others might use smartphones or devices with limited resources.

If we perform all heavy operations on the frontend, these devices may struggle and the application may become slow.

With a backend, we can manage computing resources centrally and increase server capacity when the application needs to handle more traffic.

### What Have We Learned?

- A backend is a server that receives requests, processes them, and sends responses.
- DNS helps resolve domain names into IP addresses.
- AWS EC2 provides virtual machines where we can deploy applications.
- Security Groups control which network traffic can reach our server.
- Nginx can act as a reverse proxy and forward requests to backend applications.
- Backends manage shared data, business logic, and communication with databases.
- Frontend JavaScript runs in the browser, whereas backend logic runs on the server.
- Security, database connections, and computing requirements are important reasons for keeping backend logic on the server.

### What's Next?

Now we have a basic understanding of what a backend is, how requests reach a server, and why applications need backend systems.

This gives us a good starting point for backend engineering.

In the next blog, let's explore the principles of backend engineering and understand why we should learn backend development in a structured way.
