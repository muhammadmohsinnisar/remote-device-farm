#!/bin/bash

# Remote Device Farm - Installation Script
# GitHub: https://github.com/muhammadmohsinnisar/remote-device-farm

set -e

echo "🚀 Remote Device Farm - Installation Script"
echo "==========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# Check for required tools
echo "🔍 Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js 16+ and try again.${NC}"
    echo "   Download from: https://nodejs.org/"
    exit 1
fi

# Check npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed. Please install npm and try again.${NC}"
    exit 1
fi

# Check ADB
if ! command -v adb &> /dev/null; then
    echo -e "${YELLOW}⚠️  ADB not found. Please install Android SDK Platform Tools.${NC}"
    echo "   macOS: brew install android-platform-tools"
    echo "   Linux: apt-get install android-tools-adb"
    echo "   Windows: Download from Android SDK"
    echo ""
fi

# Check scrcpy
if ! command -v scrcpy &> /dev/null; then
    echo -e "${YELLOW}⚠️  scrcpy not found. Please install scrcpy for screen sharing.${NC}"
    echo "   macOS: brew install scrcpy"
    echo "   Linux: apt-get install scrcpy"
    echo "   Windows: Download from https://github.com/Genymobile/scrcpy"
    echo ""
fi

echo -e "${GREEN}✅ Node.js $(node -v) found${NC}"
echo -e "${GREEN}✅ npm $(npm -v) found${NC}"

# Installation method selection
echo ""
echo "📦 Choose installation method:"
echo "   1) Clone from GitHub (Recommended)"
echo "   2) Download latest release"
echo ""
read -p "Enter choice (1 or 2): " choice

case $choice in
    1)
        echo ""
        echo "🔄 Cloning Remote Device Farm from GitHub..."
        if command -v git &> /dev/null; then
            git clone https://github.com/muhammadmohsinnisar/remote-device-farm.git
            cd remote-device-farm
        else
            echo -e "${RED}❌ Git is not installed. Please install Git or choose option 2.${NC}"
            exit 1
        fi
        ;;
    2)
        echo ""
        echo "📥 Downloading latest release..."
        if command -v curl &> /dev/null; then
            curl -L https://github.com/muhammadmohsinnisar/remote-device-farm/archive/refs/heads/main.zip -o remote-device-farm.zip
            if command -v unzip &> /dev/null; then
                unzip remote-device-farm.zip
                cd remote-device-farm-main
            else
                echo -e "${RED}❌ unzip is not installed. Please extract remote-device-farm.zip manually.${NC}"
                exit 1
            fi
        else
            echo -e "${RED}❌ curl is not installed. Please install curl or choose option 1.${NC}"
            exit 1
        fi
        ;;
    *)
        echo -e "${RED}❌ Invalid choice. Please run the script again.${NC}"
        exit 1
        ;;
esac

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm run install-all

# Build the client
echo ""
echo "🏗️  Building client..."
npm run build

echo ""
echo -e "${GREEN}🎉 Installation completed successfully!${NC}"
echo ""
echo -e "${BOLD}🚀 Quick Start:${NC}"
echo "   npm run dev              # Start development server"
echo "   npm run dev:network      # Start with network access"
echo "   npm start                # Start production server"
echo ""
echo -e "${BOLD}🌐 Access URLs:${NC}"
echo "   Local:   http://localhost:3001"
echo "   Network: http://[your-ip]:3001"
echo ""
echo -e "${BOLD}📱 Next Steps:${NC}"
echo "   1. Connect Android device via USB"
echo "   2. Enable USB debugging in Developer Options"
echo "   3. Run 'npm run dev' to start the server"
echo "   4. Open browser and go to http://localhost:3001"
echo ""
echo -e "${BLUE}📋 Documentation: https://github.com/muhammadmohsinnisar/remote-device-farm#readme${NC}"
echo ""
echo -e "${GREEN}Happy device farming! 🚀${NC}"
