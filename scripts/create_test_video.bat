@echo off
cd /d "%~dp0..\backend"
python -c "
import cv2, numpy as np, os
os.makedirs('data/uploads', exist_ok=True)
print('Creating test video...')
out = cv2.VideoWriter('data/uploads/test_people.mp4',
    cv2.VideoWriter_fourcc(*'mp4v'), 25, (640,480))
for i in range(500):
    frame = np.zeros((480,640,3), np.uint8)
    # Draw some shapes to simulate a scene
    frame[:,:] = [30, 30, 50]
    # Ground line
    cv2.line(frame, (0, 400), (640, 400), (60, 60, 80), 2)
    # Moving circles to simulate people
    x1 = int((i * 3) % 700) - 30
    x2 = int(320 - (i * 2) % 400)
    cv2.circle(frame, (x1, 350), 20, (100, 150, 100), -1)
    cv2.circle(frame, (x2, 380), 25, (150, 100, 150), -1)
    cv2.circle(frame, ((x1 + 100) % 640, 320), 18, (100, 100, 180), -1)
    # Frame number
    cv2.putText(frame, f'Frame: {i}/500', (10, 30),
        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (150, 150, 150), 2)
    out.write(frame)
out.release()
print('Done! Created: data/uploads/test_people.mp4')
print('Reload the page to see it in the video list.')
"
pause
