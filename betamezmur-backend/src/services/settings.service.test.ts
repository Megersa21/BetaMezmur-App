import { randomUUID } from 'node:crypto';
import { testPool } from '../config/testDatabase.js';
import {
  getUserSettings,
  updateUserSettings,
} from './settings.service.js';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

async function runTests(): Promise<void> {
  const testId = randomUUID();
  let testUserId: string | null = null;

  console.log('\nStarting user settings service tests...\n');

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
        'Settings Test User',
        `settings-test-${testId}@example.test`,
        `hash-${testId}`,
        roleResult.rows[0].id,
      ],
    );

    testUserId = userResult.rows[0].id;

    // TEST 1: Get default settings
    const initialSettings = await getUserSettings(testUserId, testPool);
    assert(initialSettings.userId === testUserId, 'User ID should match.');
    assert(initialSettings.interfaceLanguage === 'en', 'Default interfaceLanguage should be "en".');
    assert(initialSettings.theme === 'light', 'Default theme should be "light".');
    assert(initialSettings.emailNotifications === true, 'Default emailNotifications should be true.');
    console.log('PASS: Default settings retrieved.');

    // TEST 2: Update settings
    const updated = await updateUserSettings(
      testUserId,
      {
        interfaceLanguage: 'am',
        theme: 'dark',
        emailNotifications: false,
        preferences: { autoPlay: true, fontSize: 18 },
      },
      testPool,
    );

    assert(updated.interfaceLanguage === 'am', 'interfaceLanguage should be "am".');
    assert(updated.theme === 'dark', 'theme should be "dark".');
    assert(updated.emailNotifications === false, 'emailNotifications should be false.');
    assert((updated.preferences as any).autoPlay === true, 'Preference autoPlay should be true.');
    console.log('PASS: Settings updated.');

    // TEST 3: Retrieve persisted settings
    const persisted = await getUserSettings(testUserId, testPool);
    assert(persisted.interfaceLanguage === 'am', 'Persisted language should be "am".');
    assert(persisted.theme === 'dark', 'Persisted theme should be "dark".');
    assert(persisted.emailNotifications === false, 'Persisted email notifications should be false.');
    console.log('PASS: Persisted settings verified.');

    console.log('\nAll user settings service tests passed successfully.\n');
  } finally {
    try {
      if (testUserId) {
        await testPool.query('DELETE FROM user_settings WHERE user_id = $1', [testUserId]);
        await testPool.query('DELETE FROM users WHERE id = $1', [testUserId]);
      }
      console.log('Settings test cleanup completed.');
    } finally {
      await testPool.end();
    }
  }
}

runTests().catch((error: unknown) => {
  console.error('Settings test failed:', error);
  process.exitCode = 1;
});
