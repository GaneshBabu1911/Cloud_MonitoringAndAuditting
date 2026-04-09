pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                // Jenkins automatically checks out the selected repository
                checkout scm
            }
        }
        
        stage('Package') {
            steps {
                // Since this is a static site (HTML/CSS/JS), we don't compile code.
                // Instead, we package the source files into a ZIP archive.
                echo 'Packaging static files...'
                
                // Zips the necessary frontend files
                zip zipFile: 'cloudtrail-dashboard.zip', glob: '*.html, *.css, *.js'
            }
        }

        stage('Archive Artifacts') {
            steps {
                // Saves the packaged zip file inside the Jenkins build job
                // so it can be downloaded directly from the Jenkins interface
                archiveArtifacts artifacts: 'cloudtrail-dashboard.zip', allowEmptyArchive: false
            }
        }

        stage('Deploy') {
            steps {
                echo 'Deploying to server...'
                
                // TODO: Replace this section with your actual deployment commands!
                // Depending on where you host this, here are a few examples of how to deploy:
                
                // Example 1: Deploying to AWS S3
                // sh 'aws s3 sync . s3://my-cloudtrail-dashboard-bucket --exclude "*" --include "*.html" --include "*.css" --include "*.js"'
                
                // Example 2: Deploying to a Linux Server via SCP (assuming SSH keys are configured)
                // sh 'scp *.html *.js *.css deploy_user@your-server-ip:/var/www/html/'
                
                // Example 3: Build a Docker Image (if you are hosting via Docker/Nginx in Jenkins)
                // sh 'docker build -t cloudtrail-dashboard .'
                // sh 'docker run -d -p 80:80 cloudtrail-dashboard'
            }
        }
    }
    
    post {
        success {
            echo 'Pipeline completed successfully! The website is ready.'
        }
        failure {
            echo 'Pipeline failed. Please check the Jenkins logs.'
        }
    }
}
