import { randomUUID } from 'node:crypto';
import { testPool } from '../config/testDatabase.js';
import {
  createNotification,
  getUserNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from './notification.service.js';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

async function runTests(): Promise<void> {
  const testId = randomUUID();
  let testUserId: string | null = null;

  console.log('\nStarting notification service tests...\n');

  try {
    const roleResult = await testPool.query<{ id: string }>(
      'SELECT id FROM roles LIMIT 1',
    );
    assert(roleResult.rows.length > 0, 'No role exists in the database.');

    const userResult = await testPool.query<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, status, role_id)
       VALUES ($1, $2, $3, 'ACTIVE', $4)
       RETURNING id`,
      [
        'Notification Test User',
        `notif-test-${testId}@example.test`,
        `hash-${testId}`,
        roleResult.rows[0].id,
      ],
    );

    testUserId = userResult.rows[0].id;

    // TEST 1: Create notification
    const notif1 = await createNotification(
      {
        userId: testUserId,
        type: 'REVISION_SUBMITTED',
        title: 'Test Revision Submitted',
        message: 'A revision is ready for review.',
        metadata: { hymnId: '123' },
      },
      testPool,
    );

    assert(notif1.id !== undefined, 'Notification ID should exist.');
    assert(notif1.isRead === false, 'Notification should be unread initially.');
    console.log('PASS: Notification created.');

    // TEST 2: Create second notification
    const notif2 = await createNotification(
      {
        userId: testUserId,
        type: 'REVISION_APPROVED',
        title: 'Test Revision Approved',
        message: 'Your revision was approved.',
        metadata: { hymnId: '124' },
      },
      testPool,
    );

    assert(notif2.id !== undefined, 'Second notification ID should exist.');
    console.log('PASS: Second notification created.');

    // TEST 3: Get unread count
    const unreadCount = await getUnreadNotificationCount(testUserId, testPool);
    assert(unreadCount === 2, `Expected 2 unread notifications, got ${unreadCount}`);
    console.log('PASS: Unread count correct.');

    // TEST 4: Get notifications list
    const list = await getUserNotifications(testUserId, { page: 1, limit: 10 }, testPool);
    assert(list.data.length === 2, `Expected 2 notifications, got ${list.data.length}`);
    assert(list.pagination.unreadCount === 2, 'Pagination unreadCount should be 2.');
    console.log('PASS: Notifications list retrieved.');

    // TEST 5: Mark single notification as read
    const marked = await markNotificationAsRead(testUserId, notif1.id, testPool);
    assert(marked === true, 'markNotificationAsRead should return true.');

    const unreadAfterOne = await getUnreadNotificationCount(testUserId, testPool);
    assert(unreadAfterOne === 1, `Expected 1 unread notification, got ${unreadAfterOne}`);
    console.log('PASS: Single notification marked as read.');

    // TEST 6: Mark all notifications as read
    const allMarked = await markAllNotificationsAsRead(testUserId, testPool);
    assert(allMarked === 1, `Expected 1 notification marked, got ${allMarked}`);

    const finalUnread = await getUnreadNotificationCount(testUserId, testPool);
    assert(finalUnread === 0, `Expected 0 unread notifications, got ${finalUnread}`);
    console.log('PASS: All notifications marked as read.');

    console.log('\nAll notification service tests passed successfully.\n');
  } finally {
    try {
      if (testUserId) {
        await testPool.query('DELETE FROM notifications WHERE user_id = $1', [testUserId]);
        await testPool.query('DELETE FROM users WHERE id = $1', [testUserId]);
      }
      console.log('Notification test cleanup completed.');
    } finally {
      await testPool.end();
    }
  }
}

runTests().catch((error: unknown) => {
  console.error('Notification test failed:', error);
  process.exitCode = 1;
});
