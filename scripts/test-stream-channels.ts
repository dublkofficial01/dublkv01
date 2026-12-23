import assert from 'node:assert/strict';
import { STREAM_CHANNELS, canonicalChannel, channelDisplayName, SINHALA_SUBTITLE_LABEL, editableStreamName, isVoeDefaultStream, streamVersionLabel, streamVersionStyle, isLegacyStreamName, suggestedChannels, unwrapStreams, containsUsableStream } from '../src/lib/streamChannels';

assert.equal(canonicalChannel('rupawahini'), 'Rupavahini');
assert.equal(canonicalChannel('Swarnawahini'), 'Swarnavahini');
assert.equal(canonicalChannel('TV Derana'), 'TV Derana');
assert.equal(canonicalChannel('VOE'), undefined);
assert.equal(streamVersionLabel({ name: 'VOE' }, 0), 'Sirasa TV');
assert.equal(streamVersionLabel({ name: 'Server 1', label: 'Hiru TV' }, 0), 'Hiru TV');
assert.equal(streamVersionLabel({ name: 'Sirasa TV', label: 'VOE' }, 1), 'Sirasa TV');
assert.equal(streamVersionLabel({ name: 'Custom Dub' }, 0), 'Custom Dub');
assert.equal(streamVersionLabel({ name: 'Google Drive' }, 2), 'Version 3');
assert.ok(isLegacyStreamName('VIP SERVER 2'));
assert.ok(!isLegacyStreamName('Hiru TV'));
assert.deepEqual(suggestedChannels('Hiru TV සහ Sirasa TV'), ['Hiru TV','Sirasa TV']);
assert.deepEqual(suggestedChannels('සිංහලෙන් නැරඹිය හැක'), []);
const original = [{ name: 'Hiru TV', input_type: 'embed', embed_code: '<iframe src="https://example.test/a"></iframe>' }, { name: 'Sirasa TV', input_type: 'url', url: 'https://example.test/b' }];
assert.deepEqual(unwrapStreams(original), original);
assert.deepEqual(unwrapStreams({ servers: original, download_links: [{ url: 'https://example.test/d' }] }), original);
assert.deepEqual(unwrapStreams(undefined), []);
assert.ok(containsUsableStream(original[0]));
assert.ok(!containsUsableStream({ ...original[1], enabled: false }));
assert.ok(!containsUsableStream({ url: ' ' }));
const inactive = streamVersionStyle('Sirasa TV', false);
for (const channel of STREAM_CHANNELS) {
  assert.deepEqual(streamVersionStyle(channel, false), inactive);
  assert.notEqual(streamVersionStyle(channel, true).background, inactive.background);
}
assert.equal(new Set(STREAM_CHANNELS.map(c => streamVersionStyle(c, true).background)).size, STREAM_CHANNELS.length);
assert.equal(streamVersionStyle('ITN', true).color, '#FFE34D');
assert.equal(streamVersionStyle('Swarnavahini', true).color, '#FFE278');
console.log('PASS: known/legacy/custom labels, both JSON formats, enabled filtering, review suggestions and all selected/inactive channel colors.');

assert.equal(canonicalChannel('සිංහල උපසිරැසි'), 'Sinhala Subtitles');
assert.equal(canonicalChannel('සිංහල උපසිරැසි ගන්වූ'), 'Sinhala Subtitles');
assert.equal(channelDisplayName('Sinhala Subtitles'), 'සිංහල උපසිරැසි');
assert.equal(streamVersionLabel({ name: 'Sinhala Subtitles' }, 0), SINHALA_SUBTITLE_LABEL);
assert.equal(streamVersionLabel({ name: SINHALA_SUBTITLE_LABEL }, 0), SINHALA_SUBTITLE_LABEL);
assert.equal(streamVersionLabel({ name: 'VOE', label: SINHALA_SUBTITLE_LABEL }, 0), SINHALA_SUBTITLE_LABEL);
assert.equal(streamVersionStyle(SINHALA_SUBTITLE_LABEL, true).background, '#6443BD');
assert.equal(streamVersionStyle(SINHALA_SUBTITLE_LABEL, true).color, '#FFFFFF');
assert.equal(streamVersionStyle(SINHALA_SUBTITLE_LABEL, false).background, '#343842');
assert.equal(streamVersionLabel({ name: 'ස්වදේශීය හඬ' }, 0), 'ස්වදේශීය හඬ');
assert.ok(suggestedChannels('සිංහල උපසිරැසි සහිතව').includes('Sinhala Subtitles'));
console.log('PASS: localized subtitle labels, purple selected/ash inactive color, backwards-compatible keys, Sinhala custom labels.');

assert.ok(isVoeDefaultStream({ name: 'VOE' }));
assert.ok(isVoeDefaultStream({ name: 'voe', label: 'Server 1' }));
assert.equal(editableStreamName({ name: 'VOE' }, 'Server 1'), 'Sirasa TV');
assert.equal(editableStreamName({ name: 'VOE', label: 'Hiru TV' }, 'Server 1'), 'Hiru TV');
assert.equal(streamVersionLabel({ name: 'VOE', label: 'Sinhala Subtitles' }, 0), SINHALA_SUBTITLE_LABEL);
assert.equal(streamVersionLabel({ name: 'VOE', label: 'Custom Dub' }, 0), 'Custom Dub');
assert.equal(streamVersionLabel({ name: 'Server 1', label: 'VOE' }, 0), 'Sirasa TV');
assert.equal(streamVersionLabel({ name: 'Abyss' }, 0), 'Version 1');
assert.ok(!isVoeDefaultStream({ name: 'Hiru TV', label: 'VOE' }));
assert.equal(streamVersionStyle(streamVersionLabel({ name: 'VOE' }, 0), true).background, '#D71935');
console.log('PASS: legacy VOE gets Sirasa default in public/admin; explicit names take precedence; URLs are untouched.');
