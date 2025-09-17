FROM nginx:alpine

RUN rm -rf /usr/share/nginx/html/*

# Copy static website files
COPY index.html /usr/share/nginx/html/
COPY js /usr/share/nginx/html/js
COPY css /usr/share/nginx/html/css
COPY favicon.ico /usr/share/nginx/html/favicon.ico
