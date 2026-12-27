import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import OfflineBanner from '../../components/OfflineBanner.vue';

describe('OfflineBanner', () => {
  it('shows a large no-internet message only when offline', async () => {
    const wrapper = mount(OfflineBanner, { props: { offline: false } });
    expect(wrapper.find('[data-testid="offline-banner"]').exists()).toBe(false);

    await wrapper.setProps({ offline: true });
    expect(wrapper.get('[data-testid="offline-banner"]').text()).toBe('No internet connection');
  });
});
