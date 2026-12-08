import { systemNoticeTemplate } from '../index';

describe('systemNoticeTemplate', () => {
  it('renders escaped HTML and plain text output', () => {
    const rendered = systemNoticeTemplate.render({
      title: 'Platform Check <Test>',
      message: 'Status is healthy & operational.',
    });

    expect(rendered.subject).toBe('[Maritime Recruitment Platform] Platform Check <Test>');
    expect(rendered.html).toContain('Platform Check &lt;Test&gt;');
    expect(rendered.html).toContain('Status is healthy &amp; operational.');
    expect(rendered.text).toContain('Status is healthy & operational.');
  });
});
