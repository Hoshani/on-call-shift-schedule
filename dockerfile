FROM nginx:alpine

# Copy static website files
COPY index.html /usr/share/nginx/html
COPY js /usr/share/nginx/html/js
COPY css /usr/share/nginx/html/css
COPY favicon.ico /usr/share/nginx/html/favicon.ico

# Provide a custom server block that listens on port 3001 by default.
COPY nginx/default.conf /etc/nginx/conf.d/default.conf

# Expose port 3001
EXPOSE 3001

# Start Nginx server
CMD ["nginx", "-g", "daemon off;"]
