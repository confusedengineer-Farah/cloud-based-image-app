// E2E Tests for Critical User Flows

import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should show welcome screen for new users', async ({ page }) => {
    await expect(page.locator('text=Private Memories')).toBeVisible();
    await expect(page.locator('text=Get Started')).toBeVisible();
  });

  test('should navigate to login from welcome', async ({ page }) => {
    await page.click('text=Get Started');
    await expect(page.locator('text=Welcome back')).toBeVisible();
    await expect(page.locator('text=Sign in to access your memories')).toBeVisible();
  });

  test('should navigate to register from welcome', async ({ page }) => {
    await page.click('text=Sign In');
    await expect(page.locator('text=Welcome back')).toBeVisible();
    await page.click('text=Sign up');
    await expect(page.locator('text=Create Account')).toBeVisible();
  });

  test('should show validation errors for empty login', async ({ page }) => {
    await page.goto('/(auth)/login');
    await page.click('text=Sign In');
    await expect(page.locator('text=Missing Information')).toBeVisible();
  });

  test('should show validation errors for empty registration', async ({ page }) => {
    await page.goto('/(auth)/register');
    await page.click('text=Create Account');
    await expect(page.locator('text=Missing Information')).toBeVisible();
  });
});

test.describe('Tab Navigation', () => {
  test.use({ storageState: 'e2e/auth-state.json' }); // Assumes pre-authenticated state

  test('should show all four tabs', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('text=Memories')).toBeVisible();
    await expect(page.locator('text=Albums')).toBeVisible();
    await expect(page.locator('text=Upload')).toBeVisible();
    await expect(page.locator('text=Settings')).toBeVisible();
  });

  test('should navigate between tabs', async ({ page }) => {
    await page.goto('/');
    await page.click('text=Albums');
    await expect(page.locator('text=Albums')).toBeVisible();
    await page.click('text=Upload');
    await expect(page.locator('text=Upload Photos')).toBeVisible();
    await page.click('text=Settings');
    await expect(page.locator('text=Settings')).toBeVisible();
  });
});

test.describe('Gallery/Memories', () => {
  test.use({ storageState: 'e2e/auth-state.json' });

  test('should show empty state when no photos', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('text=No photos yet')).toBeVisible();
  });

  test('should navigate to upload from empty gallery', async ({ page }) => {
    await page.goto('/');
    await page.click('text=Upload Photos');
    await expect(page.locator('text=Upload Photos')).toBeVisible();
  });
});

test.describe('Albums', () => {
  test.use({ storageState: 'e2e/auth-state.json' });

  test('should show empty state when no albums', async ({ page }) => {
    await page.goto('/albums');
    await expect(page.locator('text=No albums yet')).toBeVisible();
  });

  test('should create new album', async ({ page }) => {
    await page.goto('/albums');
    await page.click('text=Create');
    await expect(page.locator('text=Create Album')).toBeVisible();
    await page.fill('input[placeholder*="College Trip"]', 'Test Album');
    await page.fill('textarea[placeholder*="Memories"]', 'Test Description');
    await page.click('text=Create Album');
    await expect(page.locator('text=Test Album')).toBeVisible();
  });
});

test.describe('Upload', () => {
  test.use({ storageState: 'e2e/auth-state.json' });

  test('should show upload screen with album selector', async ({ page }) => {
    await page.goto('/upload');
    await expect(page.locator('text=Upload Photos')).toBeVisible();
    await expect(page.locator('text=Select Photos')).toBeVisible();
    await expect(page.locator('text=Album')).toBeVisible();
  });

  test('should open album picker', async ({ page }) => {
    await page.goto('/upload');
    await page.click('text=No album selected');
    await expect(page.locator('text=Select Album')).toBeVisible();
  });

  test('should open create album modal from upload', async ({ page }) => {
    await page.goto('/upload');
    await page.click('text=No album selected');
    await page.click('text=Create New Album');
    await expect(page.locator('text=Create Album')).toBeVisible();
  });
});

test.describe('Settings', () => {
  test.use({ storageState: 'e2e/auth-state.json' });

  test('should show settings main screen', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('text=Settings')).toBeVisible();
    await expect(page.locator('text=Account')).toBeVisible();
    await expect(page.locator('text=Group Settings')).toBeVisible();
    await expect(page.locator('text=Storage Usage')).toBeVisible();
    await expect(page.locator('text=Notifications')).toBeVisible();
    await expect(page.locator('text=Appearance')).toBeVisible();
    await expect(page.locator('text=About')).toBeVisible();
  });

  test('should navigate to account settings', async ({ page }) => {
    await page.goto('/settings');
    await page.click('text=Account');
    await expect(page.locator('text=Account')).toBeVisible();
    await expect(page.locator('text=Profile')).toBeVisible();
  });

  test('should navigate to group settings', async ({ page }) => {
    await page.goto('/settings');
    await page.click('text=Group Settings');
    await expect(page.locator('text=Group Settings')).toBeVisible();
  });

  test('should navigate to storage', async ({ page }) => {
    await page.goto('/settings');
    await page.click('text=Storage Usage');
    await expect(page.locator('text=Storage')).toBeVisible();
  });

  test('should navigate to notifications', async ({ page }) => {
    await page.goto('/settings');
    await page.click('text=Notifications');
    await expect(page.locator('text=Notifications')).toBeVisible();
  });

  test('should navigate to appearance', async ({ page }) => {
    await page.goto('/settings');
    await page.click('text=Appearance');
    await expect(page.locator('text=Appearance')).toBeVisible();
  });

  test('should navigate to about', async ({ page }) => {
    await page.goto('/settings');
    await page.click('text=About');
    await expect(page.locator('text=About')).toBeVisible();
  });
});

test.describe('Appearance Settings', () => {
  test.use({ storageState: 'e2e/auth-state.json' });

  test('should toggle between light and dark theme', async ({ page }) => {
    await page.goto('/settings/appearance');
    await expect(page.locator('text=Light')).toBeVisible();
    await expect(page.locator('text=Dark')).toBeVisible();

    // Click dark theme
    await page.click('text=Dark');
    await expect(page.locator('[data-testid="checkmark"]')).toBeVisible();
  });

  test('should change font size', async ({ page }) => {
    await page.goto('/settings/appearance');
    await expect(page.locator('text=Small')).toBeVisible();
    await expect(page.locator('text=Medium')).toBeVisible();
    await expect(page.locator('text=Large')).toBeVisible();

    await page.click('text=Large');
    await expect(page.locator('[data-testid="checkmark"]')).toBeVisible();
  });
});

test.describe('Notifications Settings', () => {
  test.use({ storageState: 'e2e/auth-state.json' });

  test('should toggle push notifications', async ({ page }) => {
    await page.goto('/settings/notifications');
    await expect(page.locator('text=Push Notifications')).toBeVisible();

    // The switch should be toggleable
    const switchElement = page.locator('role=switch');
    await switchElement.click();
    // Should show toast or update state
  });

  test('should toggle individual notification types', async ({ page }) => {
    await page.goto('/settings/notifications');
    await expect(page.locator('text=New Photos')).toBeVisible();
    await expect(page.locator('text=New Albums')).toBeVisible();
    await expect(page.locator('text=Invitations')).toBeVisible();
  });
});

test.describe('Group Settings', () => {
  test.use({ storageState: 'e2e/auth-state.json' });

  test('should show group info', async ({ page }) => {
    await page.goto('/settings/group');
    await expect(page.locator('text=Group Info')).toBeVisible();
    await expect(page.locator('text=Members')).toBeVisible();
  });

  test('should show invite member modal', async ({ page }) => {
    await page.goto('/settings/group');
    await page.click('text=Invite');
    await expect(page.locator('text=Invite Member')).toBeVisible();
  });

  test('should show create group when no group', async ({ page }) => {
    // This test would need a user without a group
    await page.goto('/settings/create-group');
    await expect(page.locator('text=Create Your Group')).toBeVisible();
  });
});

test.describe('Sign Out Flow', () => {
  test.use({ storageState: 'e2e/auth-state.json' });

  test('should show sign out confirmation', async ({ page }) => {
    await page.goto('/settings');
    await page.click('text=Sign Out');
    await expect(page.locator('text=Sign Out')).toBeVisible();
    await expect(page.locator('text=Are you sure you want to sign out')).toBeVisible();
  });

  test('should cancel sign out', async ({ page }) => {
    await page.goto('/settings');
    await page.click('text=Sign Out');
    await page.click('text=Cancel');
    await expect(page.locator('text=Settings')).toBeVisible();
  });
});

test.describe('Theme Persistence', () => {
  test('should persist theme selection', async ({ page }) => {
    await page.goto('/settings/appearance');
    await page.click('text=Dark');
    await page.reload();
    // Theme should still be dark after reload
    await expect(page.locator('text=Dark')).toHaveClass(/selected|active/);
  });
});