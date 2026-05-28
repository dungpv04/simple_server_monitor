from main import send_telegram_alert

if __name__ == "__main__":
    print("🚀 Test Bot Starting...")
    test_message = "This is a test alert from the Server Monitor Bot."
    send_telegram_alert(test_message)
    print("✅ Test alert sent.")